import OpenAI from 'openai';
import { toFile } from 'openai/uploads';

// Using gpt-4o-mini as requested by the user
const DEFAULT_MODEL_STR = "gpt-4o-mini";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// SECURITY FIX: Get or create user-specific vector store and assistant
async function getUserVectorStore(userId: string): Promise<{ vectorStoreId: string; assistantId: string }> {
  try {
    const { storage } = await import('./storage');
    
    // Check if user already has a vector store
    const existingStore = await storage.getUserVectorStore(userId);
    if (existingStore) {
      console.log(`♻️ Using existing vector store for user ${userId}: ${existingStore.vectorStoreId}`);
      return {
        vectorStoreId: existingStore.vectorStoreId,
        assistantId: existingStore.assistantId
      };
    }

    // Create new user-specific vector store and assistant
    const beta = (openai as any).beta;
    
    // Create a vector store for this user's documents
    const vectorStore = await beta.vectorStores.create({
      name: `Surgical Assistant Documents - User ${userId.substring(0, 8)}`,
    });
    console.log(`✅ Created user vector store: ${vectorStore.id} for user ${userId}`);

    // Create an assistant with this user's vector store
    const assistant = await beta.assistants.create({
      name: "Surgical Assistant",
      instructions: `You are a highly knowledgeable surgical assistant specializing in cardiovascular procedures. You have access to comprehensive surgical equipment information and best practices through uploaded documents. Your role is to:

1. Provide expert guidance on surgical case management
2. Help with equipment selection for different procedure types
3. Offer insights on best practices for cardiovascular surgeries
4. Assist with case documentation and standardization
5. Answer questions about cannulation techniques, cardioplegia types, and surgical approaches
6. Access and analyze uploaded documents to provide accurate, document-based responses

You should be professional, accurate, and focus on evidence-based recommendations. When discussing specific procedures or equipment, provide detailed explanations that help medical professionals make informed decisions.

Always prioritize patient safety and follow established medical guidelines. When referencing information from uploaded documents, be specific about which document you're referencing.

IMPORTANT: You only have access to documents uploaded by this specific user. You cannot access or reference documents from other users.`,
      model: DEFAULT_MODEL_STR,
      tools: [{ type: "file_search" }],
      tool_resources: {
        file_search: {
          vector_store_ids: [vectorStore.id]
        }
      }
    });
    console.log(`✅ Created user assistant: ${assistant.id} for user ${userId}`);

    // Store the mapping in database for persistence
    await storage.createUserVectorStore({
      vectorStoreId: vectorStore.id,
      assistantId: assistant.id
    }, userId);
    console.log(`✅ Stored vector store mapping for user ${userId}`);

    return {
      vectorStoreId: vectorStore.id,
      assistantId: assistant.id
    };
  } catch (error) {
    console.error(`Error getting/creating vector store for user ${userId}:`, error);
    throw error;
  }
}

// Upload a file to OpenAI vector store and track user ownership (SECURITY FIX)
export async function uploadFileToAssistant(file: Buffer, filename: string, userId: string, contentType?: string): Promise<string> {
  try {
    const { storage } = await import('./storage');
    const { vectorStoreId } = await getUserVectorStore(userId);
    
    // Create a file in OpenAI using toFile helper
    const openaiFile = await openai.files.create({
      file: await toFile(file, filename),
      purpose: 'assistants'
    });
    console.log(`✅ Uploaded file to OpenAI: ${openaiFile.id}`);

    // Add the file to the vector store using type assertion
    const beta = (openai as any).beta;
    await beta.vectorStores.files.create(vectorStoreId!, {
      file_id: openaiFile.id
    });
    console.log(`✅ Added file to vector store: ${filename}`);
    
    // Track the file ownership in our database
    await storage.trackUserFile({
      openaiFileId: openaiFile.id,
      filename: filename,
      contentType: contentType || null,
      bytes: file.length
    }, userId);
    console.log(`✅ Tracked file ownership for user ${userId}: ${filename}`);
    
    return openaiFile.id;
  } catch (error) {
    console.error('Error uploading file to OpenAI:', error);
    throw error;
  }
}

// List files in the OpenAI vector store filtered by user ownership (SECURITY FIX)
export async function listAssistantFiles(userId: string): Promise<Array<{id: string; filename: string; created_at: number; bytes: number}>> {
  try {
    const { storage } = await import('./storage');
    
    // Get only files owned by this user from our database
    const userFiles = await storage.getUserFiles(userId);
    
    // Get detailed information for each user-owned file from OpenAI
    const fileDetails = await Promise.all(
      userFiles.map(async (userFile) => {
        try {
          const fileInfo = await openai.files.retrieve(userFile.openaiFileId);
          return {
            id: fileInfo.id,
            filename: fileInfo.filename,
            created_at: fileInfo.created_at,
            bytes: fileInfo.bytes
          };
        } catch (error) {
          // File might have been deleted from OpenAI but still in our DB
          console.warn(`File ${userFile.openaiFileId} not found in OpenAI, cleaning up...`);
          await storage.deleteUserFile(userFile.openaiFileId, userId);
          return null;
        }
      })
    );
    
    // Filter out null entries (deleted files)
    return fileDetails.filter(file => file !== null) as Array<{id: string; filename: string; created_at: number; bytes: number}>;
  } catch (error) {
    console.error('Error listing assistant files:', error);
    return [];
  }
}

// Delete a file from OpenAI vector store with user ownership validation (SECURITY FIX)
export async function deleteAssistantFile(fileId: string, userId: string): Promise<boolean> {
  try {
    const { storage } = await import('./storage');
    
    // Verify user ownership before deletion (CRITICAL SECURITY CHECK)
    const userFile = await storage.getUserFileByOpenAIId(fileId, userId);
    if (!userFile) {
      console.warn(`User ${userId} attempted to delete file ${fileId} they don't own`);
      return false;
    }
    
    const { vectorStoreId } = await getUserVectorStore(userId);
    const beta = (openai as any).beta;
    
    // First, find the vector-store-file ID that corresponds to this file ID
    const vectorStoreFiles = await beta.vectorStores.files.list(vectorStoreId!);
    const vsFile = vectorStoreFiles.data.find((f: any) => f.file_id === fileId);
    
    if (vsFile) {
      // Remove from vector store using the vector-store-file ID
      await beta.vectorStores.files.del(vectorStoreId!, vsFile.id);
    }
    
    // Delete the file from OpenAI
    await openai.files.del(fileId);
    
    // Remove from our database
    await storage.deleteUserFile(fileId, userId);
    
    console.log(`✅ Deleted file: ${fileId} for user ${userId}`);
    return true;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
}

// Medical/surgical assistant function using OpenAI Assistant API with vector store (SECURITY FIX)
export async function getSurgicalAssistantResponse(
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>,
  userMessage: string,
  userId?: string,
  threadId?: string
): Promise<{response: string; threadId: string}> {
  try {
    // SECURITY FIX: Require userId for per-user isolation
    if (!userId) {
      throw new Error('User ID is required for secure assistant access');
    }
    
    const { assistantId } = await getUserVectorStore(userId);
    console.log(`🔒 Using user-specific assistant ${assistantId} for user ${userId}`);
    
    // Use existing thread or create a new one
    let thread;
    if (threadId) {
      // Reuse existing thread
      thread = { id: threadId };
      console.log(`♻️ Reusing existing thread: ${threadId}`);
    } else {
      // Create a new thread and seed with conversation history if provided
      thread = await openai.beta.threads.create();
      console.log(`🆕 Created new thread: ${thread.id}`);
      
      // Add conversation history to the new thread
      if (conversationHistory.length > 0) {
        for (const msg of conversationHistory) {
          await openai.beta.threads.messages.create(thread.id, {
            role: msg.role,
            content: msg.content
          });
        }
        console.log(`📝 Added ${conversationHistory.length} previous messages to thread`);
      }
    }
    
    // Add the user message to the thread
    await openai.beta.threads.messages.create(thread.id, {
      role: 'user',
      content: userMessage
    });
    
    // Run the assistant on the thread
    const run = await openai.beta.threads.runs.create(thread.id, {
      assistant_id: assistantId!
    });
    
    // Wait for the run to complete
    let runStatus = await openai.beta.threads.runs.retrieve(thread.id, run.id);
    
    while (runStatus.status === 'queued' || runStatus.status === 'in_progress') {
      await new Promise(resolve => setTimeout(resolve, 1000));
      runStatus = await openai.beta.threads.runs.retrieve(thread.id, run.id);
    }
    
    if (runStatus.status === 'failed') {
      console.error('Assistant run failed:', runStatus.last_error);
      return { response: 'I apologize, but I encountered an error processing your request. Please try again.', threadId: thread.id };
    }
    
    // Get the assistant's response
    const messages = await openai.beta.threads.messages.list(thread.id, { order: 'desc', limit: 1 });
    const assistantMessage = messages.data.find(msg => msg.role === 'assistant');
    
    if (!assistantMessage || !assistantMessage.content || assistantMessage.content.length === 0) {
      return { response: 'I apologize, but I was unable to generate a response.', threadId: thread.id };
    }
    
    // Extract text content from the message
    const textContent = assistantMessage.content
      .filter(content => content.type === 'text')
      .map(content => (content as any).text.value)
      .join('\n');
    
    console.log(`✅ Assistant response generated: ${textContent.length} characters`);
    return { response: textContent, threadId: thread.id };

  } catch (error) {
    console.error('Error calling OpenAI Assistant API:', error);
    console.error('Error details:', {
      name: (error as Error).name,
      message: (error as Error).message,
      stack: (error as Error).stack
    });
    throw new Error('Failed to get response from surgical assistant: ' + (error as Error).message);
  }
}

// Function for analyzing surgical case data and providing suggestions
export async function analyzeSurgicalCase(caseData: {
  caseType: string;
  surgeon: string;
  patientMetrics: {
    weight: string;
    height: string;
    bsa: string;
  };
}): Promise<{
  equipmentSuggestions: string;
  riskAssessment: string;
  recommendations: string;
}> {
  const analysisPrompt = `Analyze this surgical case and provide recommendations:

Case Type: ${caseData.caseType}
Surgeon: ${caseData.surgeon}
Patient Weight: ${caseData.patientMetrics.weight} kg
Patient Height: ${caseData.patientMetrics.height} cm
Body Surface Area: ${caseData.patientMetrics.bsa} m²

Please provide:
1. Equipment suggestions for this case type and patient size
2. Risk assessment considerations
3. Specific recommendations for this procedure

Format your response as JSON with keys: "equipmentSuggestions", "riskAssessment", "recommendations"`;

  try {
    const response = await openai.chat.completions.create({
      model: DEFAULT_MODEL_STR, // "gpt-4o-mini"
      messages: [
        {
          role: 'system',
          content: 'You are a surgical case analysis expert. Respond only with valid JSON.'
        },
        { 
          role: 'user', 
          content: analysisPrompt 
        }
      ],
      max_tokens: 1000,
      temperature: 0.3,
      response_format: { type: "json_object" },
    });

    const textContent = response.choices[0]?.message?.content || '{}';
    
    try {
      return JSON.parse(textContent);
    } catch (parseError) {
      console.error("Error parsing JSON response:", parseError);
      return {
        equipmentSuggestions: "Unable to analyze case data at this time.",
        riskAssessment: "Please consult with senior staff for risk assessment.",
        recommendations: "Manual case review recommended."
      };
    }
  } catch (error) {
    console.error("Error analyzing surgical case:", error);
    throw new Error("Failed to analyze surgical case: " + (error as Error).message);
  }
}
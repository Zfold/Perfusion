import OpenAI from 'openai';
import { toFile } from 'openai/uploads';

// Using gpt-4o-mini as requested by the user
const DEFAULT_MODEL_STR = "gpt-4o-mini";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Create a vector store for document management (one per application)
let vectorStoreId: string | null = null;
let assistantId: string | null = null;

// Initialize the vector store and assistant
async function initializeAssistant() {
  if (vectorStoreId && assistantId) {
    return { vectorStoreId, assistantId };
  }

  try {
    // Use type assertion to bypass stale TypeScript definitions
    const beta = (openai as any).beta;
    
    // Create a vector store for document storage
    const vectorStore = await beta.vectorStores.create({
      name: "Surgical Assistant Documents",
    });
    vectorStoreId = vectorStore.id;
    console.log(`✅ Created vector store: ${vectorStoreId}`);

    // Create an assistant with the vector store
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

Always prioritize patient safety and follow established medical guidelines. When referencing information from uploaded documents, be specific about which document you're referencing.`,
      model: DEFAULT_MODEL_STR,
      tools: [{ type: "file_search" }],
      tool_resources: {
        file_search: {
          vector_store_ids: [vectorStore.id]
        }
      }
    });
    assistantId = assistant.id;
    console.log(`✅ Created assistant: ${assistantId}`);

    return { vectorStoreId, assistantId };
  } catch (error) {
    console.error("Error initializing OpenAI Assistant:", error);
    throw error;
  }
}

// Upload a file to OpenAI vector store
export async function uploadFileToAssistant(file: Buffer, filename: string): Promise<string> {
  try {
    const { assistantId, vectorStoreId } = await initializeAssistant();
    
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
    
    return openaiFile.id;
  } catch (error) {
    console.error('Error uploading file to OpenAI:', error);
    throw error;
  }
}

// List files in the OpenAI vector store
export async function listAssistantFiles(): Promise<Array<{id: string; filename: string; created_at: number; bytes: number}>> {
  try {
    const { vectorStoreId } = await initializeAssistant();
    
    const beta = (openai as any).beta;
    const vectorStoreFiles = await beta.vectorStores.files.list(vectorStoreId!);
    
    // Get detailed information for each file
    const fileDetails = await Promise.all(
      vectorStoreFiles.data.map(async (vsFile: any) => {
        const fileInfo = await openai.files.retrieve(vsFile.file_id);
        return {
          id: fileInfo.id,
          filename: fileInfo.filename,
          created_at: fileInfo.created_at,
          bytes: fileInfo.bytes
        };
      })
    );
    
    return fileDetails;
  } catch (error) {
    console.error('Error listing assistant files:', error);
    return [];
  }
}

// Delete a file from OpenAI vector store
export async function deleteAssistantFile(fileId: string): Promise<boolean> {
  try {
    const { vectorStoreId } = await initializeAssistant();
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
    
    console.log(`✅ Deleted file: ${fileId}`);
    return true;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
}

// Medical/surgical assistant function using OpenAI Assistant API with vector store
export async function getSurgicalAssistantResponse(
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>,
  userMessage: string,
  userId?: string,
  threadId?: string
): Promise<{response: string; threadId: string}> {
  try {
    const { assistantId } = await initializeAssistant();
    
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
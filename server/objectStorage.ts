// Object Storage service for surgical case management system
// This is based on the blueprint:javascript_object_storage integration
import { Storage, File } from "@google-cloud/storage";
import { Response } from "express";
import { randomUUID } from "crypto";
// Simple object storage without ACL complexity for now
// import {
//   ObjectAclPolicy,
//   ObjectPermission,
//   canAccessObject,
//   getObjectAclPolicy,
//   setObjectAclPolicy,
// } from "./objectAcl";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

// The object storage client is used to interact with the object storage service.
export const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

// The object storage service is used to interact with the object storage service.
export class ObjectStorageService {
  constructor() {}

  // Gets the public object search paths.
  getPublicObjectSearchPaths(): Array<string> {
    const pathsStr = process.env.PUBLIC_OBJECT_SEARCH_PATHS || "";
    const paths = Array.from(
      new Set(
        pathsStr
          .split(",")
          .map((path) => path.trim())
          .filter((path) => path.length > 0)
      )
    );
    if (paths.length === 0) {
      throw new Error(
        "PUBLIC_OBJECT_SEARCH_PATHS not set. Create a bucket in 'Object Storage' " +
          "tool and set PUBLIC_OBJECT_SEARCH_PATHS env var (comma-separated paths)."
      );
    }
    return paths;
  }

  // Gets the private object directory.
  getPrivateObjectDir(): string {
    const dir = process.env.PRIVATE_OBJECT_DIR || "";
    if (!dir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }
    return dir;
  }

  // Search for a public object from the search paths.
  async searchPublicObject(filePath: string): Promise<File | null> {
    for (const searchPath of this.getPublicObjectSearchPaths()) {
      const fullPath = `${searchPath}/${filePath}`;

      // Full path format: /<bucket_name>/<object_name>
      const { bucketName, objectName } = parseObjectPath(fullPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);

      // Check if file exists
      const [exists] = await file.exists();
      if (exists) {
        return file;
      }
    }

    return null;
  }

  // Downloads an object to the response (simplified without ACL)
  async downloadObject(file: File, res: Response, cacheTtlSec: number = 3600) {
    try {
      // Get file metadata
      const [metadata] = await file.getMetadata();
      
      // Set appropriate headers for private files
      res.set({
        "Content-Type": metadata.contentType || "application/octet-stream",
        "Content-Length": metadata.size,
        "Cache-Control": `private, max-age=${cacheTtlSec}`,
      });

      // Stream the file to the response
      const stream = file.createReadStream();

      stream.on("error", (err) => {
        console.error("Stream error:", err);
        if (!res.headersSent) {
          res.status(500).json({ error: "Error streaming file" });
        }
      });

      stream.pipe(res);
    } catch (error) {
      console.error("Error downloading file:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Error downloading file" });
      }
    }
  }

  // Gets the upload URL for an object entity.
  async getObjectEntityUploadURL(): Promise<string> {
    const privateObjectDir = this.getPrivateObjectDir();
    if (!privateObjectDir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }

    const objectId = randomUUID();
    const fullPath = `${privateObjectDir}/uploads/${objectId}`;

    const { bucketName, objectName } = parseObjectPath(fullPath);

    // Sign URL for PUT method with TTL
    return signObjectURL({
      bucketName,
      objectName,
      method: "PUT",
      ttlSec: 900,
    });
  }

  // Gets the object entity file from the object path.
  async getObjectEntityFile(objectPath: string): Promise<File> {
    console.log("🔍 getObjectEntityFile called with path:", objectPath);
    
    if (!objectPath.startsWith("/objects/")) {
      console.log("❌ Path doesn't start with /objects/");
      throw new ObjectNotFoundError();
    }

    const parts = objectPath.slice(1).split("/");
    console.log("📁 Path parts:", parts);
    
    if (parts.length < 2) {
      console.log("❌ Not enough path parts");
      throw new ObjectNotFoundError();
    }

    const entityId = parts.slice(1).join("/");
    let entityDir = this.getPrivateObjectDir();
    console.log("🏠 Private object dir:", entityDir);
    console.log("🆔 Entity ID:", entityId);
    
    if (!entityDir.endsWith("/")) {
      entityDir = `${entityDir}/`;
    }
    const objectEntityPath = `${entityDir}${entityId}`;
    console.log("📂 Full object path:", objectEntityPath);
    
    const { bucketName, objectName } = parseObjectPath(objectEntityPath);
    console.log("🪣 Bucket:", bucketName, "Object:", objectName);
    
    const bucket = objectStorageClient.bucket(bucketName);
    const objectFile = bucket.file(objectName);
    const [exists] = await objectFile.exists();
    console.log("✅ File exists:", exists);
    
    if (!exists) {
      console.log("❌ Object not found at final path:", objectEntityPath);
      throw new ObjectNotFoundError();
    }
    return objectFile;
  }

  normalizeObjectEntityPath(
    rawPath: string,
  ): string {
    if (!rawPath.startsWith("https://storage.googleapis.com/")) {
      return rawPath;
    }
  
    // Extract the path from the URL by removing query parameters and domain
    const url = new URL(rawPath);
    const rawObjectPath = url.pathname;
  
    // Remove the leading bucket name from the path
    const pathParts = rawObjectPath.split('/').filter(part => part.length > 0);
    if (pathParts.length < 2) {
      return rawPath;
    }
    
    // Remove bucket name (first part) and reconstruct the object path
    const objectPath = '/' + pathParts.slice(1).join('/');
    
    let objectEntityDir = this.getPrivateObjectDir();
    if (!objectEntityDir.endsWith("/")) {
      objectEntityDir = `${objectEntityDir}/`;
    }
  
    if (!objectPath.startsWith(objectEntityDir)) {
      return objectPath;
    }
  
    // Extract the entity ID from the path  
    const entityId = objectPath.slice(objectEntityDir.length);
    return `/objects/${entityId}`;
  }

  // Simplified - no ACL system needed for basic functionality

  // List files for a user
  async listUserFiles(userId: string): Promise<Array<{
    name: string;
    path: string;
    size: number;
    contentType: string;
    uploaded: Date;
  }>> {
    try {
      const privateObjectDir = this.getPrivateObjectDir();
      const userDir = `${privateObjectDir}/users/${userId}`;
      const { bucketName, objectName } = parseObjectPath(userDir);
      const bucket = objectStorageClient.bucket(bucketName);
      
      const [files] = await bucket.getFiles({
        prefix: objectName,
      });

      return files.map(file => {
        const rawFileName = file.name.split('/').pop() || file.name;
        // Decode URL-encoded characters in filename (spaces, etc.)
        const fileName = decodeURIComponent(rawFileName);
        // Create the correct path based on how getObjectEntityFile expects it
        // The file is stored at: /.private/users/{userId}/{rawFileName} (with URL encoding)
        // But we need to use the raw name for the object path to match storage
        const objectPath = `/objects/users/${userId}/${rawFileName}`;
        return {
          name: fileName, // Display name (decoded)
          path: objectPath, // Path for access (encoded as stored)
          size: parseInt(file.metadata.size?.toString() || '0'),
          contentType: file.metadata.contentType || 'application/octet-stream',
          uploaded: new Date(file.metadata.timeCreated || Date.now()),
        };
      });
    } catch (error) {
      console.error("Error listing user files:", error);
      return [];
    }
  }

  // Delete a file
  async deleteUserFile(userId: string, fileName: string): Promise<boolean> {
    try {
      const privateObjectDir = this.getPrivateObjectDir();
      const filePath = `${privateObjectDir}/users/${userId}/${fileName}`;
      const { bucketName, objectName } = parseObjectPath(filePath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);
      
      await file.delete();
      return true;
    } catch (error) {
      console.error("Error deleting file:", error);
      return false;
    }
  }

  // Get upload URL for user files
  async getUserFileUploadURL(userId: string, fileName: string): Promise<string> {
    const privateObjectDir = this.getPrivateObjectDir();
    const fullPath = `${privateObjectDir}/users/${userId}/${fileName}`;
    const { bucketName, objectName } = parseObjectPath(fullPath);

    return signObjectURL({
      bucketName,
      objectName,
      method: "PUT",
      ttlSec: 900,
    });
  }
}

function parseObjectPath(path: string): {
  bucketName: string;
  objectName: string;
} {
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  const pathParts = path.split("/");
  if (pathParts.length < 3) {
    throw new Error("Invalid path: must contain at least a bucket name");
  }

  const bucketName = pathParts[1];
  const objectName = pathParts.slice(2).join("/");

  return {
    bucketName,
    objectName,
  };
}

async function signObjectURL({
  bucketName,
  objectName,
  method,
  ttlSec,
}: {
  bucketName: string;
  objectName: string;
  method: "GET" | "PUT" | "DELETE" | "HEAD";
  ttlSec: number;
}): Promise<string> {
  const request = {
    bucket_name: bucketName,
    object_name: objectName,
    method,
    expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
  };
  const response = await fetch(
    `${REPLIT_SIDECAR_ENDPOINT}/object-storage/signed-object-url`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    }
  );
  if (!response.ok) {
    throw new Error(
      `Failed to sign object URL, errorcode: ${response.status}, ` +
        `make sure you're running on Replit`
    );
  }

  const { signed_url: signedURL } = await response.json();
  return signedURL;
}
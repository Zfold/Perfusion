import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, Upload, Download, FileText, File } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import axios from "axios";

interface FileInfo {
  name: string;
  path: string;
  size: number;
  contentType: string;
  uploaded: string;
}

export function FileManager() {
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user files
  const { data: files = [], isLoading } = useQuery<FileInfo[]>({
    queryKey: ["/api/files"],
  });

  // Upload file mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      setIsUploading(true);
      
      try {
        // Get upload URL
        const { data: uploadData } = await axios.post("/api/files/upload-url", {
          fileName: file.name,
        });

        // Upload file directly to storage
        await axios.put(uploadData.uploadURL, file, {
          headers: {
            "Content-Type": file.type,
          },
        });

        // Set ACL policy for the uploaded file
        await axios.post("/api/files/set-policy", {
          fileURL: uploadData.uploadURL,
        });

        return file.name;
      } finally {
        setIsUploading(false);
      }
    },
    onSuccess: (fileName) => {
      toast({
        title: "File uploaded successfully",
        description: `${fileName} has been uploaded to your documents.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/files"] });
      setSelectedFile(null);
    },
    onError: (error) => {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: "There was an error uploading your file. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete file mutation
  const deleteMutation = useMutation({
    mutationFn: async (fileName: string) => {
      await axios.delete(`/api/files/${encodeURIComponent(fileName)}`);
      return fileName;
    },
    onSuccess: (fileName) => {
      toast({
        title: "File deleted",
        description: `${fileName} has been removed from your documents.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/files"] });
    },
    onError: (error) => {
      console.error("Delete error:", error);
      toast({
        title: "Delete failed",
        description: "There was an error deleting the file. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setSelectedFile(file || null);
  };

  const handleUpload = () => {
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  const handleDelete = (fileName: string) => {
    if (window.confirm(`Are you sure you want to delete ${fileName}?`)) {
      deleteMutation.mutate(fileName);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getFileIcon = (contentType: string) => {
    if (contentType.startsWith("text/")) return <FileText className="h-4 w-4" />;
    return <File className="h-4 w-4" />;
  };

  return (
    <div className="space-y-6" data-testid="file-manager">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload New Document
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Input
              type="file"
              onChange={handleFileSelect}
              accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.gif"
              data-testid="input-file-select"
            />
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || isUploading}
              data-testid="button-upload"
            >
              {isUploading ? "Uploading..." : "Upload"}
            </Button>
          </div>
          {selectedFile && (
            <p className="text-sm text-muted-foreground">
              Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Documents</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-muted-foreground">Loading files...</p>
          ) : files.length === 0 ? (
            <p className="text-center text-muted-foreground" data-testid="text-no-files">
              No documents uploaded yet. Upload your first document above.
            </p>
          ) : (
            <div className="space-y-2">
              {files.map((file) => (
                <div
                  key={file.name}
                  className="flex items-center justify-between p-3 border rounded-lg"
                  data-testid={`file-item-${file.name}`}
                >
                  <div className="flex items-center gap-3">
                    {getFileIcon(file.contentType)}
                    <div>
                      <p className="font-medium" data-testid={`text-filename-${file.name}`}>
                        {file.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatFileSize(file.size)} • Uploaded {new Date(file.uploaded).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(file.path, "_blank")}
                      data-testid={`button-download-${file.name}`}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(file.name)}
                      disabled={deleteMutation.isPending}
                      data-testid={`button-delete-${file.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
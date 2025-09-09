import { Download, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface HeaderProps {
  activeTab: 'new-case' | 'history';
  onTabChange: (tab: 'new-case' | 'history') => void;
}

export default function Header({ activeTab, onTabChange }: HeaderProps) {
  const { toast } = useToast();
  
  const { data: cases } = useQuery({
    queryKey: ['/api/cases'],
    enabled: false
  });

  const handleExport = async () => {
    try {
      const response = await fetch('/api/cases');
      const casesData = await response.json();
      
      if (!response.ok) {
        throw new Error(casesData.message || 'Failed to export data');
      }

      const csv = convertToCSV(casesData);
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `surgical-cases-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Export Successful",
        description: "Case data has been exported to CSV file.",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export case data. Please try again.",
        variant: "destructive",
      });
    }
  };

  const convertToCSV = (data: any[]) => {
    if (data.length === 0) return 'No data available';
    
    const headers = ['Date', 'Case Type', 'Surgeon', 'Patient Size', 'Arterial Cannula', 'Venous Cannula', 'Cardioplegia Type'];
    const csvContent = [
      headers.join(','),
      ...data.map(row => [
        new Date(row.createdAt).toLocaleDateString(),
        row.caseType,
        row.surgeon,
        row.patientSize,
        row.arterialCannula,
        row.venousCannula,
        row.cardioplegiaType
      ].map(field => `"${field}"`).join(','))
    ].join('\n');
    
    return csvContent;
  };

  return (
    <header className="bg-card border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <div className="flex items-center">
              <Heart className="text-primary text-2xl mr-3" />
              <h1 className="text-xl font-semibold text-foreground">Surgical Case Management</h1>
            </div>
          </div>
          <nav className="flex items-center space-x-6">
            <button 
              className={`font-medium transition-colors ${
                activeTab === 'new-case' 
                  ? 'text-foreground' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              onClick={() => onTabChange('new-case')}
              data-testid="button-new-case"
            >
              New Case
            </button>
            <button 
              className={`font-medium transition-colors ${
                activeTab === 'history' 
                  ? 'text-foreground' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              onClick={() => onTabChange('history')}
              data-testid="button-case-history"
            >
              Case History
            </button>
            <Button
              onClick={handleExport}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              data-testid="button-export"
            >
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </nav>
        </div>
      </div>
    </header>
  );
}

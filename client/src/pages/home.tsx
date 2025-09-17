import { useState } from "react";
import * as React from "react";
import Header from "@/components/header";
import CaseForm from "@/components/case-form";
import SuggestionsPanel from "@/components/suggestions-panel";
import CaseHistory from "@/components/case-history";
import { FileManager } from "@/components/file-manager";

export default function Home() {
  const [activeTab, setActiveTab] = useState<'new-case' | 'history' | 'files'>('new-case');
  const [selectedCaseType, setSelectedCaseType] = useState('');
  const [selectedSurgeon, setSelectedSurgeon] = useState('');

  // Expose tab switching function globally for edit functionality
  React.useEffect(() => {
    (window as any).switchToNewCaseTab = () => {
      setActiveTab('new-case');
    };
    
    return () => {
      delete (window as any).switchToNewCaseTab;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'new-case' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <CaseForm 
                onCaseTypeChange={setSelectedCaseType}
                onSurgeonChange={setSelectedSurgeon}
              />
            </div>
            <div className="lg:col-span-1">
              <SuggestionsPanel 
                caseType={selectedCaseType}
                surgeon={selectedSurgeon}
                onViewAllCases={() => setActiveTab('history')}
              />
            </div>
          </div>
        ) : activeTab === 'history' ? (
          <CaseHistory />
        ) : (
          <FileManager />
        )}
      </main>
    </div>
  );
}

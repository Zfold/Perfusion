import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Copy, Edit, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function CaseHistory() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCaseType, setFilterCaseType] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: cases, isLoading } = useQuery({
    queryKey: ['/api/cases'],
  });

  const deleteCaseMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/cases/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cases'] });
      toast({
        title: "Case Deleted",
        description: "The case has been successfully deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete case. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteCase = (id: string) => {
    deleteCaseMutation.mutate(id);
  };

  const handleEditCase = (caseData: any) => {
    // Copy case data to the form by using the global applySuggestionsToForm function
    if ((window as any).applySuggestionsToForm) {
      // Switch to new case tab first
      if ((window as any).switchToNewCaseTab) {
        (window as any).switchToNewCaseTab();
      }
      
      // Apply the case data to the form
      (window as any).applySuggestionsToForm({
        caseType: caseData.caseType,
        redo: caseData.redo,
        weight: caseData.weight,
        height: caseData.height,
        bsa: caseData.bsa,
        surgeon: caseData.surgeon,
        arterialCannula: caseData.arterialCannula,
        svcEntry: caseData.svcEntry,
        ivcEntry: caseData.ivcEntry,
        femVenous: caseData.femVenous,
        femArterial: caseData.femArterial,
        cardioplegiaType: caseData.cardioplegiaType,
        notes: caseData.notes
      });
      
      toast({
        title: "Case Loaded for Editing",
        description: "Case data has been loaded into the form. Make your changes and save.",
      });
    }
  };

  const handleDuplicateCase = (case_: any) => {
    // Apply the case data to the form (this would require lifting state up or using a different approach)
    toast({
      title: "Case Data Ready",
      description: "Switch to 'New Case' tab to create a duplicate.",
    });
  };

  const getDisplayValue = (value: string) => {
    const displayMap: Record<string, string> = {
      "adult-large": "Adult Large",
      "adult-medium": "Adult Medium", 
      "adult-small": "Adult Small",
      "pediatric-large": "Pediatric Large",
      "pediatric-small": "Pediatric Small",
      "neonate": "Neonate",
      "20fr": "20 French",
      "22fr": "22 French",
      "24fr": "24 French",
      "26fr": "26 French",
      "8fr-pediatric": "8 French (Pediatric)",
      "10fr-pediatric": "10 French (Pediatric)",
      "28fr-straight": "28 French Straight",
      "32fr-straight": "32 French Straight",
      "36fr-straight": "36 French Straight",
      "28fr-angled": "28 French Angled",
      "32fr-angled": "32 French Angled",
      "14fr-pediatric": "14 French (Pediatric)",
      "cold-blood": "Cold Blood",
      "warm-blood": "Warm Blood",
      "crystalloid": "Crystalloid",
      "del-nido": "Del Nido",
      "histidine": "Histidine-Based",
      "dr-anderson": "Dr. Anderson",
      "dr-chen": "Dr. Chen",
      "dr-martinez": "Dr. Martinez",
      "dr-patel": "Dr. Patel",
      "dr-williams": "Dr. Williams",
      "cabg": "CABG",
      "avr": "AVR",
      "mvr-avr": "MVR-AVR",
      "tvr": "TVR",
      "triple-valve": "Triple Valve",
      "cabg-valve": "CABG-VALVE",
      "ascending-aneurysm": "Ascending Aneurysm",
      "ascending-avr": "Ascending AVR",
      "total-arch": "Total Arch",
      "circ-arrest": "Circ Arrest",
      "left-heart-bypass": "Left Heart Bypass",
      "lung-tx": "Lung TX",
      "heart-tx": "Heart TX",
      "yes": "Yes",
      "no": "No",
    };
    return displayMap[value] || value;
  };

  const filteredCases = cases?.filter((case_: any) => {
    const matchesSearch = !searchTerm || 
      Object.values(case_).some((value: any) => 
        value?.toString().toLowerCase().includes(searchTerm.toLowerCase())
      );
    const matchesFilter = !filterCaseType || filterCaseType === "all" || case_.caseType === filterCaseType;
    return matchesSearch && matchesFilter;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Card className="bg-card border-border shadow-sm">
      <CardHeader className="border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-2xl font-semibold text-foreground">Case History</CardTitle>
          <div className="mt-4 sm:mt-0 flex items-center space-x-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                type="text" 
                placeholder="Search cases..."
                className="pl-10 pr-4"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                data-testid="input-search-cases"
              />
            </div>
            {/* Filter */}
            <Select value={filterCaseType} onValueChange={setFilterCaseType}>
              <SelectTrigger className="w-48" data-testid="select-filter-case-type">
                <SelectValue placeholder="All Case Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Case Types</SelectItem>
                <SelectItem value="cabg">CABG</SelectItem>
                <SelectItem value="avr">AVR</SelectItem>
                <SelectItem value="mvr-avr">MVR-AVR</SelectItem>
                <SelectItem value="tvr">TVR</SelectItem>
                <SelectItem value="triple-valve">Triple Valve</SelectItem>
                <SelectItem value="cabg-valve">CABG-VALVE</SelectItem>
                <SelectItem value="ascending-aneurysm">Ascending Aneurysm</SelectItem>
                <SelectItem value="ascending-avr">Ascending AVR</SelectItem>
                <SelectItem value="total-arch">Total Arch</SelectItem>
                <SelectItem value="circ-arrest">Circ Arrest</SelectItem>
                <SelectItem value="left-heart-bypass">Left Heart Bypass</SelectItem>
                <SelectItem value="lung-tx">Lung TX</SelectItem>
                <SelectItem value="heart-tx">Heart TX</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="text-foreground">Date</TableHead>
                <TableHead className="text-foreground">Case Type</TableHead>
                <TableHead className="text-foreground">REDO</TableHead>
                <TableHead className="text-foreground">Surgeon</TableHead>
                <TableHead className="text-foreground">Weight (kg)</TableHead>
                <TableHead className="text-foreground">Height (cm)</TableHead>
                <TableHead className="text-foreground">BSA (m²)</TableHead>
                <TableHead className="text-foreground">Arterial Cannula</TableHead>
                <TableHead className="text-foreground">SVC Entry</TableHead>
                <TableHead className="text-foreground">IVC Entry</TableHead>
                <TableHead className="text-foreground">Fem Venous</TableHead>
                <TableHead className="text-foreground">Fem Arterial</TableHead>
                <TableHead className="text-foreground">Cardioplegia</TableHead>
                <TableHead className="text-foreground">Notes</TableHead>
                <TableHead className="text-right text-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCases && filteredCases.length > 0 ? (
                filteredCases.map((case_: any) => (
                  <TableRow key={case_.id} className="hover:bg-muted/20 transition-colors" data-testid={`row-case-${case_.id}`}>
                    <TableCell className="text-foreground">
                      {new Date(case_.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {case_.caseType}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {getDisplayValue(case_.redo)}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {getDisplayValue(case_.surgeon)}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {case_.weight}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {case_.height}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {case_.bsa}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {getDisplayValue(case_.arterialCannula)}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {case_.svcEntry || '-'}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {case_.ivcEntry || '-'}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {case_.femVenous || '-'}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {case_.femArterial || '-'}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {getDisplayValue(case_.cardioplegiaType)}
                    </TableCell>
                    <TableCell className="text-foreground max-w-[200px]">
                      {case_.notes ? (
                        <div className="truncate" title={case_.notes}>
                          {case_.notes}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDuplicateCase(case_)}
                          title="Duplicate Case"
                          data-testid={`button-duplicate-${case_.id}`}
                        >
                          <Copy className="h-4 w-4 text-primary" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditCase(case_)}
                          title="Edit Case"
                          data-testid={`button-edit-${case_.id}`}
                        >
                          <Edit className="h-4 w-4 text-primary" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Delete Case"
                              data-testid={`button-delete-${case_.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Confirm Deletion</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete this case? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteCase(case_.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete Case
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={15} className="text-center py-8 text-muted-foreground">
                    {searchTerm || filterCaseType ? "No cases match your search criteria." : "No cases found. Create your first case to get started."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {filteredCases && filteredCases.length > 0 && (
          <div className="p-6 border-t border-border">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Showing {filteredCases.length} of {cases?.length || 0} cases
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Lightbulb, Clock, ExternalLink, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SuggestionsPanelProps {
  caseType: string;
  surgeon: string;
  onViewAllCases?: () => void;
}

export default function SuggestionsPanel({ caseType, surgeon, onViewAllCases }: SuggestionsPanelProps) {
  const { toast } = useToast();

  const { data: suggestions, isLoading } = useQuery({
    queryKey: ['/api/suggestions', caseType, surgeon],
    queryFn: () => fetch(`/api/suggestions?caseType=${encodeURIComponent(caseType)}&surgeon=${encodeURIComponent(surgeon)}`).then(res => res.json()),
    enabled: !!(caseType && surgeon),
  }) as { data: any, isLoading: boolean };

  const { data: recentCases } = useQuery({
    queryKey: ['/api/cases'],
    select: (data: any[]) => data.slice(0, 3),
  });

  const handleApplySuggestions = () => {
    if (suggestions?.suggestions && (window as any).applySuggestionsToForm) {
      (window as any).applySuggestionsToForm(suggestions.suggestions);
      toast({
        title: "Suggestions Applied",
        description: "Form has been filled with suggested values.",
      });
    }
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

  return (
    <div className="space-y-6">
      {/* Smart Suggestions Panel */}
      <Card className="bg-card border-border shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-foreground flex items-center">
            <Lightbulb className="text-yellow-500 mr-2 h-5 w-5" />
            Smart Suggestions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!caseType || !surgeon ? (
            <div className="text-center py-8 text-muted-foreground">
              <Info className="mx-auto h-12 w-12 mb-3 opacity-50" />
              <p className="text-sm">
                Select a case type and surgeon to see suggested configurations from your history.
              </p>
            </div>
          ) : isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-sm text-muted-foreground mt-2">Loading suggestions...</p>
            </div>
          ) : suggestions && suggestions.suggestions ? (
            <div className="space-y-4">
              {/* Case Type REDO Statistics */}
              {suggestions && suggestions.caseTypeStats && (
                <div className="bg-muted/50 border border-border rounded-lg p-3 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">
                      {caseType} REDO Pattern:
                    </span>
                    <span className="text-primary font-semibold">
                      {suggestions.caseTypeStats?.redoPercentage}% REDO rate
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {suggestions.caseTypeStats?.message}
                  </p>
                </div>
              )}
              <div className="suggestion-card text-white p-4 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-white">
                    Based on {suggestions?.count || 0} similar {caseType} case{(suggestions?.count || 0) !== 1 ? 's' : ''}
                  </span>
                  <Button variant="ghost" size="sm" className="text-white/90 hover:text-white h-auto p-1">
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>REDO:</span>
                    <span className="font-medium" data-testid="text-suggested-redo">
                      {getDisplayValue(suggestions?.suggestions?.redo)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Weight:</span>
                    <span className="font-medium" data-testid="text-suggested-weight">
                      {suggestions?.suggestions?.weight} kg
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Height:</span>
                    <span className="font-medium" data-testid="text-suggested-height">
                      {suggestions?.suggestions?.height} cm
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>BSA:</span>
                    <span className="font-medium" data-testid="text-suggested-bsa">
                      {suggestions?.suggestions?.bsa} m²
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Arterial Cannula:</span>
                    <span className="font-medium" data-testid="text-suggested-arterial-cannula">
                      {getDisplayValue(suggestions?.suggestions?.arterialCannula)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>SVC Entry:</span>
                    <span className="font-medium" data-testid="text-suggested-svc-entry">
                      {suggestions?.suggestions?.svcEntry || 'Not specified'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>IVC Entry:</span>
                    <span className="font-medium" data-testid="text-suggested-ivc-entry">
                      {suggestions?.suggestions?.ivcEntry || 'Not specified'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Fem Venous:</span>
                    <span className="font-medium" data-testid="text-suggested-fem-venous">
                      {suggestions?.suggestions?.femVenous || 'Not specified'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Fem Arterial:</span>
                    <span className="font-medium" data-testid="text-suggested-fem-arterial">
                      {suggestions?.suggestions?.femArterial || 'Not specified'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cardioplegia:</span>
                    <span className="font-medium" data-testid="text-suggested-cardioplegia">
                      {getDisplayValue(suggestions?.suggestions?.cardioplegiaType)}
                    </span>
                  </div>
                  {suggestions?.suggestions?.notes && (
                    <div className="flex flex-col space-y-1">
                      <span>Common Notes:</span>
                      <span className="text-sm text-muted-foreground italic" data-testid="text-suggested-notes">
                        {suggestions?.suggestions?.notes}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="flex space-x-2 mt-4">
                  <Button 
                    className="flex-1 bg-white/20 hover:bg-white/30 text-white border-none"
                    onClick={handleApplySuggestions}
                    data-testid="button-apply-suggestions"
                  >
                    Apply All
                  </Button>
                </div>
              </div>

              {/* Alternative Options */}
              {suggestions.alternatives && Object.values(suggestions.alternatives).some((alts: any) => alts.length > 0) && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-foreground">Alternative Options:</h4>
                  <div className="space-y-1">
                    {suggestions.alternatives.arterialCannula?.map((alt: any, index: number) => (
                      <Button
                        key={index}
                        variant="secondary"
                        className="w-full justify-start text-sm h-auto py-2"
                        data-testid={`button-alt-arterial-${index}`}
                      >
                        <span className="text-muted-foreground">Arterial:</span> 
                        <span className="ml-1">{getDisplayValue(alt.value)}</span>
                        <span className="text-xs text-muted-foreground ml-1">({alt.count} case{alt.count !== 1 ? 's' : ''})</span>
                      </Button>
                    ))}
                    {suggestions.alternatives.cardioplegiaType?.map((alt: any, index: number) => (
                      <Button
                        key={index}
                        variant="secondary"
                        className="w-full justify-start text-sm h-auto py-2"
                        data-testid={`button-alt-cardioplegia-${index}`}
                      >
                        <span className="text-muted-foreground">Cardioplegia:</span>
                        <span className="ml-1">{getDisplayValue(alt.value)}</span>
                        <span className="text-xs text-muted-foreground ml-1">({alt.count} case{alt.count !== 1 ? 's' : ''})</span>
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Info className="mx-auto h-12 w-12 mb-3 opacity-50" />
              <p className="text-sm">
                No historical data found for this combination. This will be your first case with these parameters.
              </p>
              {/* Show case-type stats even when no surgeon-specific data exists */}
              {suggestions?.caseTypeStats && suggestions.caseTypeStats.totalCaseTypeCases > 0 && (
                <div className="bg-muted/50 border border-border rounded-lg p-3 mt-4">
                  <p className="text-xs text-muted-foreground">
                    {suggestions.caseTypeStats.message}
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Cases Panel */}
      <Card className="bg-card border-border shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-foreground flex items-center">
            <Clock className="text-muted-foreground mr-2 h-5 w-5" />
            Recent Cases
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentCases && recentCases.length > 0 ? (
            <div className="space-y-3">
              {recentCases.map((case_: any) => (
                <div 
                  key={case_.id}
                  className="border border-border rounded-lg p-3 hover:bg-muted/50 transition-colors cursor-pointer"
                  data-testid={`card-recent-case-${case_.id}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-foreground">
                      {case_.caseType}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(case_.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {getDisplayValue(case_.surgeon)} • {case_.weight}kg, {case_.height}cm (BSA: {case_.bsa}m²)
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="mx-auto h-12 w-12 mb-3 opacity-50" />
              <p className="text-sm">No recent cases found.</p>
            </div>
          )}
          
          <Button 
            variant="ghost" 
            className="w-full mt-4 text-primary hover:text-primary/80"
            onClick={onViewAllCases}
            data-testid="button-view-all-cases"
          >
            View All Cases →
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

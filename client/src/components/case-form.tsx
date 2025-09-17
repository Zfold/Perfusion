import { useForm } from "react-hook-form";
import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { insertSurgicalCaseSchema, type InsertSurgicalCase } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import { Save, RotateCcw } from "lucide-react";
import Chatbot from "@/components/chatbot";
import { CaseTypeCombobox } from "@/components/case-type-combobox";

interface CaseFormProps {
  onCaseTypeChange: (caseType: string) => void;
  onSurgeonChange: (surgeon: string) => void;
}



const SURGEONS = [
  { value: "dr-davies", label: "Dr. Davies" },
  { value: "dr-still", label: "Dr. Still" },
  { value: "dr-lewis", label: "Dr. Lewis" },
  { value: "dr-vardis", label: "Dr. Vardis" },
  { value: "dr-eudaily", label: "Dr. Eudaily" },
  { value: "dr-venkat", label: "Dr. Venkat" },
  { value: "dr-orozco", label: "Dr. Orozco" },
];

const ARTERIAL_CANNULAS = [
  { value: "20-curved", label: "20 Curved" },
  { value: "22-curved", label: "22 Curved" },
  { value: "7.0-mc3", label: "7.0 MC3" },
  { value: "8.0-mc3", label: "8.0 MC3" },
  { value: "22-eopa", label: "22 EOPA" },
  { value: "24-eopa", label: "24 EOPA" },
  { value: "15-femoral", label: "15 Femoral" },
  { value: "17-femoral", label: "17 Femoral" },
  { value: "19-femoral", label: "19 Femoral" },
  { value: "21-femoral", label: "21 Femoral" },
  { value: "18-optisite", label: "18 Optisite" },
  { value: "20-optisite", label: "20 Optisite" },
  { value: "22-optisite", label: "22 Optisite" },
];


const CARDIOPLEGIA_TYPES = [
  { value: "micro-blood", label: "Micro-Blood" },
  { value: "micro-del-nido", label: "Micro-Del Nido" },
  { value: "crystalloid-del-nido", label: "Crystalloid Del Nido" },
];

export default function CaseForm({ onCaseTypeChange, onSurgeonChange }: CaseFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InsertSurgicalCase>({
    resolver: zodResolver(insertSurgicalCaseSchema),
    defaultValues: {
      caseType: "",
      redo: "",
      weight: "",
      height: "",
      bsa: "",
      surgeon: "",
      arterialCannula: "",
      svcEntry: "",
      ivcEntry: "",
      femVenous: "",
      femArterial: "",
      cardioplegiaType: "",
      notes: "",
    },
  });

  // Calculate BSA when weight or height changes
  const calculateBSA = (weightKg: number, heightCm: number): number => {
    if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return 0;
    // BSA = 0.007184 × W^0.425 × H^0.725
    const W = weightKg;
    const H = heightCm;
    const bsa = 0.007184 * Math.pow(W, 0.425) * Math.pow(H, 0.725);
    return Math.round(bsa * 100) / 100; // Round to 2 decimal places
  };

  // Watch weight and height to calculate BSA automatically
  const weight = form.watch("weight");
  const height = form.watch("height");
  
  useEffect(() => {
    const weightNum = parseFloat(weight);
    const heightNum = parseFloat(height);
    if (!isNaN(weightNum) && !isNaN(heightNum) && weightNum > 0 && heightNum > 0) {
      const bsa = calculateBSA(weightNum, heightNum);
      form.setValue("bsa", bsa.toString(), { shouldDirty: true });
    } else if (weight === "" || height === "") {
      form.setValue("bsa", "", { shouldDirty: true });
    }
  }, [weight, height, form.setValue]);

  const createCaseMutation = useMutation({
    mutationFn: async (data: InsertSurgicalCase) => {
      const response = await apiRequest("POST", "/api/cases", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cases'] });
      toast({
        title: "Case Saved",
        description: "Surgical case has been successfully saved.",
      });
      form.reset();
      onCaseTypeChange("");
      onSurgeonChange("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save case. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertSurgicalCase) => {
    createCaseMutation.mutate(data);
  };

  const handleReset = () => {
    form.reset();
    onCaseTypeChange("");
    onSurgeonChange("");
  };

  const applySuggestions = (suggestions: any) => {
    if (suggestions.redo) form.setValue("redo", suggestions.redo);
    if (suggestions.weight) form.setValue("weight", suggestions.weight);
    if (suggestions.height) form.setValue("height", suggestions.height);
    if (suggestions.bsa) form.setValue("bsa", suggestions.bsa);
    if (suggestions.arterialCannula) form.setValue("arterialCannula", suggestions.arterialCannula);
    if (suggestions.svcEntry) form.setValue("svcEntry", suggestions.svcEntry);
    if (suggestions.ivcEntry) form.setValue("ivcEntry", suggestions.ivcEntry);
    if (suggestions.femVenous) form.setValue("femVenous", suggestions.femVenous);
    if (suggestions.femArterial) form.setValue("femArterial", suggestions.femArterial);
    if (suggestions.cardioplegiaType) form.setValue("cardioplegiaType", suggestions.cardioplegiaType);
    if (suggestions.notes) form.setValue("notes", suggestions.notes);
  };

  // Expose applySuggestions to parent components via window
  (window as any).applySuggestionsToForm = applySuggestions;

  return (
    <Card className="bg-card border-border shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-2xl font-semibold text-foreground">New Surgical Case</CardTitle>
          <span className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString()}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="caseType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    Case Type <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <CaseTypeCombobox
                      value={field.value}
                      onChange={(value) => {
                        field.onChange(value);
                        onCaseTypeChange(value);
                        // Clear REDO selection when case type changes
                        form.setValue("redo", "");
                      }}
                      placeholder="Select or enter case type..."
                      data-testid="combobox-case-type"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="redo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    REDO <span className="text-destructive">*</span>
                  </FormLabel>
                  {form.watch("caseType") && (
                    <p className="text-xs text-muted-foreground mb-2">
                      Is this a repeat/revision of a previous {form.watch("caseType")} procedure?
                    </p>
                  )}
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="flex flex-row space-x-6"
                      data-testid="radio-group-redo"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="yes" id="redo-yes" />
                        <label htmlFor="redo-yes" className="text-sm font-medium cursor-pointer">
                          Yes
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="no" id="redo-no" />
                        <label htmlFor="redo-no" className="text-sm font-medium cursor-pointer">
                          No
                        </label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="weight"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">
                      Weight (kg) <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        placeholder="70.0"
                        {...field}
                        data-testid="input-weight"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="height"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">
                      Height (cm) <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="1"
                        min="0"
                        placeholder="170"
                        {...field}
                        data-testid="input-height"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="bsa"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">
                      BSA (m²) <span className="text-muted-foreground">(calculated)</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        readOnly
                        placeholder="0.00"
                        className="bg-muted"
                        data-testid="input-bsa"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="surgeon"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    Surgeon <span className="text-destructive">*</span>
                  </FormLabel>
                  <Select 
                    onValueChange={(value) => {
                      field.onChange(value);
                      onSurgeonChange(value);
                    }} 
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-surgeon">
                        <SelectValue placeholder="Select surgeon..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {SURGEONS.map((surgeon) => (
                        <SelectItem key={surgeon.value} value={surgeon.value}>
                          {surgeon.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="arterialCannula"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    Arterial Cannula <span className="text-destructive">*</span>
                  </FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-arterial-cannula">
                        <SelectValue placeholder="Select arterial cannula..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ARTERIAL_CANNULAS.map((cannula) => (
                        <SelectItem key={cannula.value} value={cannula.value}>
                          {cannula.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="svcEntry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">SVC Entry</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="SVC cannula" 
                        {...field} 
                        data-testid="input-svc-entry"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="ivcEntry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">IVC Entry</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="IVC cannula" 
                        {...field} 
                        data-testid="input-ivc-entry"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="femVenous"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">Fem Venous</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Femoral venous cannula" 
                        {...field} 
                        data-testid="input-fem-venous"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="femArterial"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">Fem Arterial</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Femoral arterial cannula" 
                        {...field} 
                        data-testid="input-fem-arterial"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="cardioplegiaType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    Cardioplegia Type <span className="text-destructive">*</span>
                  </FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-cardioplegia-type">
                        <SelectValue placeholder="Select cardioplegia type..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CARDIOPLEGIA_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">Notes</FormLabel>
                  <FormControl>
                    <textarea
                      className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-vertical"
                      placeholder="Document any unusual events, complications, or special considerations during the procedure..."
                      {...field}
                      data-testid="textarea-notes"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Surgical Assistant Chatbot */}
            <div className="py-8 border-t border-border">
              <Chatbot />
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={handleReset}
                data-testid="button-reset-form"
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Reset Form
              </Button>
              <Button
                type="submit"
                disabled={createCaseMutation.isPending}
                data-testid="button-save-case"
              >
                <Save className="mr-2 h-4 w-4" />
                {createCaseMutation.isPending ? "Saving..." : "Save Case"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

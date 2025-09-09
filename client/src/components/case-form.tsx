import { useForm } from "react-hook-form";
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
import { Save, RotateCcw } from "lucide-react";

interface CaseFormProps {
  onCaseTypeChange: (caseType: string) => void;
  onSurgeonChange: (surgeon: string) => void;
}

const CASE_TYPES = [
  { value: "cabg", label: "CABG" },
  { value: "avr", label: "AVR" },
  { value: "mvr-avr", label: "MVR-AVR" },
  { value: "tvr", label: "TVR" },
  { value: "triple-valve", label: "Triple Valve" },
  { value: "cabg-valve", label: "CABG-VALVE" },
  { value: "ascending-aneurysm", label: "Ascending Aneurysm" },
  { value: "ascending-avr", label: "Ascending AVR" },
  { value: "total-arch", label: "Total Arch" },
  { value: "circ-arrest", label: "Circ Arrest" },
  { value: "left-heart-bypass", label: "Left Heart Bypass" },
  { value: "lung-tx", label: "Lung TX" },
  { value: "heart-tx", label: "Heart TX" },
];

const PATIENT_SIZES = [
  { value: "adult-large", label: "Adult Large (>80kg)" },
  { value: "adult-medium", label: "Adult Medium (60-80kg)" },
  { value: "adult-small", label: "Adult Small (40-60kg)" },
  { value: "pediatric-large", label: "Pediatric Large (20-40kg)" },
  { value: "pediatric-small", label: "Pediatric Small (<20kg)" },
  { value: "neonate", label: "Neonate (<5kg)" },
];

const SURGEONS = [
  { value: "dr-anderson", label: "Dr. Anderson" },
  { value: "dr-chen", label: "Dr. Chen" },
  { value: "dr-martinez", label: "Dr. Martinez" },
  { value: "dr-patel", label: "Dr. Patel" },
  { value: "dr-williams", label: "Dr. Williams" },
];

const ARTERIAL_CANNULAS = [
  { value: "20fr", label: "20 French" },
  { value: "22fr", label: "22 French" },
  { value: "24fr", label: "24 French" },
  { value: "26fr", label: "26 French" },
  { value: "8fr-pediatric", label: "8 French (Pediatric)" },
  { value: "10fr-pediatric", label: "10 French (Pediatric)" },
];

const VENOUS_CANNULAS = [
  { value: "28fr-straight", label: "28 French Straight" },
  { value: "32fr-straight", label: "32 French Straight" },
  { value: "36fr-straight", label: "36 French Straight" },
  { value: "28fr-angled", label: "28 French Angled" },
  { value: "32fr-angled", label: "32 French Angled" },
  { value: "14fr-pediatric", label: "14 French (Pediatric)" },
];

const CARDIOPLEGIA_TYPES = [
  { value: "cold-blood", label: "Cold Blood Cardioplegia" },
  { value: "warm-blood", label: "Warm Blood Cardioplegia" },
  { value: "crystalloid", label: "Crystalloid Cardioplegia" },
  { value: "del-nido", label: "Del Nido Cardioplegia" },
  { value: "histidine", label: "Histidine-Based" },
];

export default function CaseForm({ onCaseTypeChange, onSurgeonChange }: CaseFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InsertSurgicalCase>({
    resolver: zodResolver(insertSurgicalCaseSchema),
    defaultValues: {
      caseType: "",
      redo: "",
      patientSize: "",
      surgeon: "",
      arterialCannula: "",
      venousCannula: "",
      cardioplegiaType: "",
    },
  });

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
    if (suggestions.patientSize) form.setValue("patientSize", suggestions.patientSize);
    if (suggestions.arterialCannula) form.setValue("arterialCannula", suggestions.arterialCannula);
    if (suggestions.venousCannula) form.setValue("venousCannula", suggestions.venousCannula);
    if (suggestions.cardioplegiaType) form.setValue("cardioplegiaType", suggestions.cardioplegiaType);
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
                  <Select 
                    onValueChange={(value) => {
                      field.onChange(value);
                      onCaseTypeChange(value);
                      // Clear REDO selection when case type changes
                      form.setValue("redo", "");
                    }} 
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-case-type">
                        <SelectValue placeholder="Select case type..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CASE_TYPES.map((type) => (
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
              name="redo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    REDO <span className="text-destructive">*</span>
                  </FormLabel>
                  {form.watch("caseType") && (
                    <p className="text-xs text-muted-foreground mb-2">
                      Is this a repeat/revision of a previous {CASE_TYPES.find(type => type.value === form.watch("caseType"))?.label} procedure?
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

            <FormField
              control={form.control}
              name="patientSize"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    Patient Size <span className="text-destructive">*</span>
                  </FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-patient-size">
                        <SelectValue placeholder="Select patient size..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {PATIENT_SIZES.map((size) => (
                        <SelectItem key={size.value} value={size.value}>
                          {size.label}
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

            <FormField
              control={form.control}
              name="venousCannula"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    Venous Cannula <span className="text-destructive">*</span>
                  </FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-venous-cannula">
                        <SelectValue placeholder="Select venous cannula..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {VENOUS_CANNULAS.map((cannula) => (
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

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { apiRequest } from "@/lib/queryClient";
import type { UserCaseType } from "@shared/schema";

interface CaseTypeComboboxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  "data-testid"?: string;
}

export function CaseTypeCombobox({
  value,
  onChange,
  placeholder = "Select or enter case type...",
  disabled = false,
  "data-testid": testId,
}: CaseTypeComboboxProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const queryClient = useQueryClient();

  // Fetch user case types
  const { data: caseTypes = [], isLoading } = useQuery<UserCaseType[]>({
    queryKey: ['/api/case-types'],
    enabled: !disabled,
  });

  // Mutation to add new case type
  const addCaseTypeMutation = useMutation({
    mutationFn: async (caseType: string) => {
      const response = await apiRequest("POST", "/api/case-types", { caseType });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/case-types'] });
    },
  });

  // Update search value when external value changes
  useEffect(() => {
    setSearchValue(value);
  }, [value]);

  const caseTypeValues = caseTypes.map(ct => ct.caseType);
  const filteredCaseTypes = caseTypeValues.filter(ct =>
    ct.toLowerCase().includes(searchValue.toLowerCase())
  );

  const handleSelect = (selectedValue: string) => {
    onChange(selectedValue);
    setSearchValue(selectedValue);
    setOpen(false);
  };

  const handleInputChange = (inputValue: string) => {
    setSearchValue(inputValue);
    onChange(inputValue);
  };

  const handleKeyDown = async (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && searchValue && !caseTypeValues.includes(searchValue)) {
      // Add new case type if it doesn't exist
      try {
        await addCaseTypeMutation.mutateAsync(searchValue);
      } catch (error) {
        console.error("Failed to add case type:", error);
      }
    }
  };

  // Add case type when user types and blurs the input
  const handleBlur = async () => {
    if (searchValue && !caseTypeValues.includes(searchValue)) {
      try {
        await addCaseTypeMutation.mutateAsync(searchValue);
      } catch (error) {
        console.error("Failed to add case type:", error);
      }
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={disabled || isLoading}
          data-testid={testId}
        >
          {value || placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <Command>
          <CommandInput
            placeholder="Search or type new case type..."
            value={searchValue}
            onValueChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            data-testid={testId ? `${testId}-input` : undefined}
          />
          <CommandEmpty>
            {searchValue ? (
              <div className="p-2 text-sm text-muted-foreground">
                Press Enter to add "{searchValue}" as a new case type
              </div>
            ) : (
              "No case types found."
            )}
          </CommandEmpty>
          {filteredCaseTypes.length > 0 && (
            <CommandGroup>
              {filteredCaseTypes.map((caseType) => (
                <CommandItem
                  key={caseType}
                  value={caseType}
                  onSelect={handleSelect}
                  data-testid={testId ? `${testId}-option-${caseType}` : undefined}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === caseType ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {caseType}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}
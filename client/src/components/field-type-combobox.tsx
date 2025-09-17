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

interface FieldTypeOption {
  id: string;
  [key: string]: any; // To accommodate different field name properties
}

interface FieldTypeComboboxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  "data-testid"?: string;
  apiEndpoint: string; // e.g., "/api/surgeons", "/api/arterial-cannulas"
  fieldKey: string; // e.g., "surgeon", "arterialCannula", "cardioplegiaType"
  addPayloadKey: string; // e.g., "surgeon", "arterialCannula", "cardioplegiaType"
  emptyMessage?: string;
}

export function FieldTypeCombobox({
  value,
  onChange,
  placeholder = "Select or enter option...",
  disabled = false,
  "data-testid": testId,
  apiEndpoint,
  fieldKey,
  addPayloadKey,
  emptyMessage = "No options found.",
}: FieldTypeComboboxProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const queryClient = useQueryClient();

  // Fetch field type options
  const { data: options = [], isLoading } = useQuery<FieldTypeOption[]>({
    queryKey: [apiEndpoint],
    enabled: !disabled,
  });

  // Mutation to add new field type
  const addFieldTypeMutation = useMutation({
    mutationFn: async (fieldValue: string) => {
      const payload = { [addPayloadKey]: fieldValue };
      const response = await apiRequest("POST", apiEndpoint, payload);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [apiEndpoint] });
    },
  });

  // Update search value when external value changes
  useEffect(() => {
    setSearchValue(value);
  }, [value]);

  const fieldValues = options.map(opt => opt[fieldKey] as string);
  const filteredOptions = fieldValues.filter(opt =>
    opt.toLowerCase().includes(searchValue.toLowerCase())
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
    if (e.key === "Enter" && searchValue && !fieldValues.includes(searchValue)) {
      // Add new field type if it doesn't exist
      try {
        await addFieldTypeMutation.mutateAsync(searchValue);
      } catch (error) {
        console.error("Failed to add field type:", error);
      }
    }
  };

  // Add field type when user types and blurs the input
  const handleBlur = async () => {
    if (searchValue && !fieldValues.includes(searchValue)) {
      try {
        await addFieldTypeMutation.mutateAsync(searchValue);
      } catch (error) {
        console.error("Failed to add field type:", error);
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
            placeholder={`Search or type new ${addPayloadKey}...`}
            value={searchValue}
            onValueChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            data-testid={testId ? `${testId}-input` : undefined}
          />
          <CommandEmpty>
            {searchValue ? (
              <div className="p-2 text-sm text-muted-foreground">
                Press Enter to add "{searchValue}" as a new {addPayloadKey}
              </div>
            ) : (
              emptyMessage
            )}
          </CommandEmpty>
          {filteredOptions.length > 0 && (
            <CommandGroup>
              {filteredOptions.map((option) => (
                <CommandItem
                  key={option}
                  value={option}
                  onSelect={handleSelect}
                  data-testid={testId ? `${testId}-option-${option}` : undefined}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === option ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {option}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}
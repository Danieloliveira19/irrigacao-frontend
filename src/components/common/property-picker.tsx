"use client";

// frontend/src/components/common/property-picker.tsx
import { useEffect, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProperties } from "@/lib/api/hooks";
import type { Property } from "@/lib/api/types";

const KEY = "selected_property_id";

/** Propriedade selecionada (lembrada entre as páginas) */
export function useSelectedProperty() {
  const properties = useProperties();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    const saved = Number(localStorage.getItem(KEY));
    if (saved) setSelectedId(saved);
  }, []);

  const list = properties.data ?? [];
  const property: Property | undefined = list.find((p) => p.id === selectedId) ?? list[0];

  function select(id: number) {
    setSelectedId(id);
    localStorage.setItem(KEY, String(id));
  }

  return { properties, list, property, select };
}

export function PropertyPicker({
  list,
  property,
  onSelect,
}: {
  list: Property[];
  property: Property | undefined;
  onSelect: (id: number) => void;
}) {
  if (list.length <= 1) return null;

  return (
    <div className="w-64">
      <Select value={property ? String(property.id) : ""} onValueChange={(v) => onSelect(Number(v))}>
        <SelectTrigger className="rounded-xl bg-white">
          <SelectValue placeholder="Propriedade">{property?.name}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {list.map((p) => (
            <SelectItem key={p.id} value={String(p.id)}>
              {p.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

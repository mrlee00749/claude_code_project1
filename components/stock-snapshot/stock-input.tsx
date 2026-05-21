"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { parseInput } from "@/lib/parse-input";

export const EMPTY_INPUT_MESSAGE = "종목코드 또는 종목명을 입력해주세요";

export interface StockInputProps {
  onSubmit: (raw: string) => void;
  initialValue?: string;
}

export function StockInput({ onSubmit, initialValue = "" }: StockInputProps) {
  const [value, setValue] = useState(initialValue);
  const [showEmptyError, setShowEmptyError] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseInput(value);
    if (parsed.kind === "empty") {
      setShowEmptyError(true);
      return;
    }
    setShowEmptyError(false);
    onSubmit(value);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={showEmptyError || undefined}>
          <FieldLabel htmlFor="stock-input">종목코드 또는 종목명</FieldLabel>
          <div className="flex items-start gap-2">
            <Input
              id="stock-input"
              data-testid="stock-input"
              value={value}
              placeholder="예: 005930 또는 삼성전자"
              aria-invalid={showEmptyError || undefined}
              onChange={(event) => {
                setValue(event.target.value);
                if (showEmptyError) setShowEmptyError(false);
              }}
              className="flex-1"
            />
            <Button type="submit">조회</Button>
          </div>
          {showEmptyError && (
            <FieldDescription className="text-destructive">
              {EMPTY_INPUT_MESSAGE}
            </FieldDescription>
          )}
        </Field>
      </FieldGroup>
    </form>
  );
}

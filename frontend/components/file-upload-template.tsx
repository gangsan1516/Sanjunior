"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
} from "react";
import {
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FeatureFilePreview } from "@/components/feature-file-preview";
import { getApiBaseUrl } from "@/lib/api";

// 백엔드 FeatureService.ALLOWED_EXTENSIONS와 같아야 합니다.
const ACCEPTED_EXTENSIONS = [".csv", ".xls", ".xlsx"];

function isAcceptedFile(file: File) {
  const name = file.name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((extension) => name.endsWith(extension));
}

// 백엔드 FeatureUploadResult(Pydantic) 응답 구조와 동일합니다.
type FeatureUploadResult = {
  file_name: string;
  saved_name: string;
  size_bytes: number;
};

// 백엔드 FeatureFileInfo(Pydantic) 응답 구조와 동일합니다.
type FeatureFileInfo = {
  file_name: string;
  size_bytes: number;
  uploaded_at: string;
};

type UploadItem = {
  id: string;
  file: File;
  status: "uploading" | "saved" | "failed";
  message: string | null;
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function requireApiBaseUrl(): string {
  const apiBaseUrl = getApiBaseUrl();
  if (!apiBaseUrl) {
    throw new Error(
      "백엔드 서버 주소(NEXT_PUBLIC_API_BASE_URL)가 설정되지 않았습니다."
    );
  }
  return apiBaseUrl;
}

async function throwResponseError(response: Response, fallback: string) {
  const body: unknown = await response.json().catch(() => null);
  const detail =
    body && typeof body === "object" && "detail" in body ? body.detail : null;
  throw new Error(typeof detail === "string" ? detail : fallback);
}

async function uploadFile(file: File): Promise<FeatureUploadResult> {
  const response = await fetch(
    `${requireApiBaseUrl()}/feature/upload?file_name=${encodeURIComponent(file.name)}`,
    {
      method: "POST",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    }
  );
  if (!response.ok) {
    await throwResponseError(response, "파일을 저장하지 못했습니다.");
  }
  return response.json() as Promise<FeatureUploadResult>;
}

async function fetchSavedFiles(): Promise<FeatureFileInfo[]> {
  const response = await fetch(`${requireApiBaseUrl()}/feature/files`);
  if (!response.ok) {
    await throwResponseError(response, "저장된 파일 목록을 불러오지 못했습니다.");
  }
  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("저장된 파일 목록을 불러오지 못했습니다.");
  }
  return data as FeatureFileInfo[];
}

function formatUploadedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" });
}

export function FileUploadTemplate() {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedFiles, setSavedFiles] = useState<FeatureFileInfo[] | null>(null);
  const [savedFilesError, setSavedFilesError] = useState<string | null>(null);
  const [previewFileName, setPreviewFileName] = useState<string | null>(null);

  const refreshSavedFiles = useCallback(() => {
    fetchSavedFiles()
      .then((files) => {
        setSavedFiles(files);
        setSavedFilesError(null);
      })
      .catch((reason: unknown) =>
        setSavedFilesError(
          reason instanceof Error && reason.message
            ? reason.message
            : "저장된 파일 목록을 불러오지 못했습니다."
        )
      );
  }, []);

  useEffect(() => {
    refreshSavedFiles();
  }, [refreshSavedFiles]);

  function updateItem(id: string, change: Partial<UploadItem>) {
    setItems((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...change } : item))
    );
  }

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const selected = Array.from(fileList);
    const accepted = selected.filter(isAcceptedFile);
    setError(
      accepted.length < selected.length
        ? "CSV, XLS, XLSX 파일만 올릴 수 있습니다."
        : null
    );

    const newItems: UploadItem[] = accepted.map((file) => ({
      id: crypto.randomUUID(),
      file,
      status: "uploading",
      message: null,
    }));
    setItems((previous) => [...previous, ...newItems]);

    // 드롭(또는 선택)한 파일은 바로 백엔드로 보내 저장합니다.
    newItems.forEach((item) => {
      uploadFile(item.file)
        .then((result) => {
          updateItem(item.id, {
            status: "saved",
            message: `${result.saved_name}(으)로 저장됨`,
          });
          refreshSavedFiles();
          setPreviewFileName(result.saved_name);
        })
        .catch((reason: unknown) =>
          updateItem(item.id, {
            status: "failed",
            message:
              reason instanceof Error && reason.message
                ? reason.message
                : "파일을 저장하지 못했습니다.",
          })
        );
    });
  }

  function removeItem(id: string) {
    setItems((previous) => previous.filter((item) => item.id !== id));
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    addFiles(event.dataTransfer.files);
  }

  const isUploading = items.some((item) => item.status === "uploading");

  return (
    <Card>
      <CardHeader>
        <CardTitle>피처 작업</CardTitle>
        <CardDescription>
          피처 엔지니어링에 사용할 CSV·엑셀 파일을 올려 주세요. 올리면 바로
          서버에 저장됩니다.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <label
          htmlFor={inputId}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors hover:bg-muted/50 has-[:focus-visible]:border-ring ${
            isDragging ? "border-ring bg-muted/50" : "border-border"
          }`}
        >
          <Upload aria-hidden="true" className="size-8 text-muted-foreground" />
          <span className="text-sm font-medium">
            파일을 끌어다 놓거나 클릭해서 선택하세요
          </span>
          <span className="text-xs text-muted-foreground">
            CSV · XLS · XLSX · 여러 개 선택 가능 · 파일당 최대 10MB
          </span>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={ACCEPTED_EXTENSIONS.join(",")}
            multiple
            className="sr-only"
            onChange={(event) => {
              addFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </label>

        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}

        {items.length > 0 && (
          <ul
            aria-label="업로드한 파일"
            aria-live="polite"
            className="divide-y rounded-xl border"
          >
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-3 py-2">
                <FileText
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted-foreground"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{item.file.name}</p>
                  <p
                    className={`truncate text-xs ${
                      item.status === "failed"
                        ? "text-destructive"
                        : "text-muted-foreground"
                    }`}
                  >
                    {item.status === "uploading"
                      ? "저장 중..."
                      : item.message}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">
                  {formatFileSize(item.file.size)}
                </span>
                {item.status === "uploading" && (
                  <Loader2
                    aria-label="저장 중"
                    className="size-4 animate-spin text-muted-foreground"
                  />
                )}
                {item.status === "saved" && (
                  <CheckCircle2
                    aria-label="저장됨"
                    className="size-4 text-emerald-600"
                  />
                )}
                {item.status === "failed" && (
                  <XCircle aria-label="실패" className="size-4 text-destructive" />
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`${item.file.name} 목록에서 지우기`}
                  onClick={() => removeItem(item.id)}
                  disabled={item.status === "uploading"}
                >
                  <X aria-hidden="true" className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <section aria-labelledby={`${inputId}-saved-title`} className="pt-2">
          <div className="flex items-center justify-between gap-2">
            <h3 id={`${inputId}-saved-title`} className="text-sm font-semibold">
              저장된 파일{savedFiles ? ` · ${savedFiles.length}개` : ""}
            </h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={refreshSavedFiles}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              새로고침
            </Button>
          </div>
          {savedFilesError ? (
            <p role="alert" className="mt-2 text-xs text-destructive">
              {savedFilesError}
            </p>
          ) : savedFiles === null ? (
            <p className="mt-2 text-xs text-muted-foreground">불러오는 중...</p>
          ) : savedFiles.length === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              아직 저장된 파일이 없습니다.
            </p>
          ) : (
            <ul className="mt-2 divide-y rounded-xl border">
              {savedFiles.map((file) => (
                <li
                  key={file.file_name}
                  className="flex items-center gap-3 px-3 py-2"
                >
                  <FileSpreadsheet
                    aria-hidden="true"
                    className="size-5 shrink-0 text-muted-foreground"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {file.file_name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatFileSize(file.size_bytes)}
                  </span>
                  <span className="w-32 text-right text-xs text-muted-foreground">
                    {formatUploadedAt(file.uploaded_at)}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`${file.file_name} 미리보기`}
                    aria-pressed={previewFileName === file.file_name}
                    onClick={() => setPreviewFileName(file.file_name)}
                  >
                    미리보기
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {previewFileName && (
          <FeatureFilePreview key={previewFileName} fileName={previewFileName} />
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          목록에서 지워도 서버에 저장된 파일은 삭제되지 않습니다.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setItems([]);
            setError(null);
            inputRef.current?.focus();
          }}
          disabled={items.length === 0 || isUploading}
        >
          목록 비우기
        </Button>
      </CardFooter>
    </Card>
  );
}

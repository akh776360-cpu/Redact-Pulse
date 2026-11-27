import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FileText, FileSpreadsheet, Sparkles, UploadCloud, X, CheckCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { InfoTip } from '@/components/ui/info-tip'
import { Panel } from '@/components/ui/panel'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  ALL_PII_CATEGORIES,
  PII_CATEGORIES,
  type EnabledCategories,
  type PiiCategory,
} from '@/utils/piiEngine'
import { cn } from '@/lib/utils'

interface InputWorkspaceProps {
  inputText: string
  onInputChange: (value: string) => void
  fileName: string | null
  fileType: 'txt' | 'csv' | null
  onFileLoaded: (content: string, name: string, type: 'txt' | 'csv') => void
  onClearFile: () => void
  onLoadSample: () => void
  enabledCategories: EnabledCategories
  onToggleCategory: (category: PiiCategory) => void
  onToggleAllCategories: (enable: boolean) => void
  countsByCategory: Record<PiiCategory, number>
}

export function InputWorkspace({
  inputText,
  onInputChange,
  fileName,
  fileType,
  onFileLoaded,
  onClearFile,
  onLoadSample,
  enabledCategories,
  onToggleCategory,
  onToggleAllCategories,
  countsByCategory,
}: InputWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const dragDepthRef = useRef(0)

  useEffect(() => {
    if (!fileError) return
    const timer = window.setTimeout(() => setFileError(null), 4500)
    return () => window.clearTimeout(timer)
  }, [fileError])

  const handleFile = (file: File) => {
    setFileError(null)
    const lower = file.name.toLowerCase()
    const isCsv = lower.endsWith('.csv')
    const isTxt = lower.endsWith('.txt') || lower.endsWith('.log')

    if (!isCsv && !isTxt) {
      setFileError('Only .txt and .csv files are supported.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : ''
      onFileLoaded(content, file.name, isCsv ? 'csv' : 'txt')
    }
    reader.onerror = () => {
      setFileError('Failed to read file in browser memory.')
    }
    reader.readAsText(file)
  }

  const hasFiles = (e: DragEvent<HTMLElement>) => Array.from(e.dataTransfer.types).includes('Files')

  // Handled on the whole input area (not just the dropzone) so a file dropped on the textarea
  // is ingested locally instead of the browser navigating away to open it.
  const handleDragEnter = (e: DragEvent<HTMLElement>) => {
    if (!hasFiles(e)) return
    e.preventDefault()
    dragDepthRef.current += 1
    setIsDragging(true)
  }

  const handleDragOver = (e: DragEvent<HTMLElement>) => {
    if (!hasFiles(e)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }

  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
    if (!hasFiles(e)) return
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setIsDragging(false)
  }

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    if (!hasFiles(e)) return
    e.preventDefault()
    dragDepthRef.current = 0
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    e.target.value = ''
  }

  const lineCount = inputText ? inputText.split(/\r\n|\r|\n/).length : 0
  const enabledCount = ALL_PII_CATEGORIES.filter((c) => enabledCategories[c]).length
  const allEnabled = enabledCount === ALL_PII_CATEGORIES.length
  const counterTone = allEnabled
    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
    : enabledCount === 0
      ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
      : 'border-amber-500/35 bg-amber-500/10 text-amber-300'

  return (
    <TooltipProvider delayDuration={150}>
      <Panel
        className="p-4 sm:p-5"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              1. Raw Input &amp; File Ingestion
            </h2>
            <p className="flex flex-wrap items-center gap-x-1 text-xs text-slate-400">
              <span>
                Paste logs, tickets, or drop a <code className="text-slate-300">.txt</code> /{' '}
                <code className="text-slate-300">.csv</code> file. Processed strictly in-memory.
              </span>
              <InfoTip label="Why local processing matters">
                Pasted logs often carry emails, phones, PAN, Aadhaar and cards. Sending them to an AI
                tool, tracker or cloud scrubber is a breach and compliance risk. Sanitize here first,
                then share the output.
              </InfoTip>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onLoadSample}
              className="active:scale-[0.98]"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Load Sample Noisy Data
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="active:scale-[0.98]"
            >
              <UploadCloud className="h-3.5 w-3.5 text-emerald-400" />
              Upload .TXT / .CSV
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,.log"
              onChange={handleFileInput}
              className="hidden"
            />
          </div>
        </div>

        {/* Dual Input Area: Textarea + Dropzone */}
        <div className="grid gap-3 lg:grid-cols-12">
          <div className="lg:col-span-9">
            <div className="relative overflow-hidden rounded-lg border border-[#1E293B] bg-[#070B14] transition-colors focus-within:border-emerald-500/50 focus-within:ring-1 focus-within:ring-emerald-500/30">
              <div className="flex items-center justify-between border-b border-[#1E293B] bg-[#0B1120] px-3 py-1.5 text-[11px] text-slate-400">
                <div className="flex items-center gap-2">
                  {fileName ? (
                    <span className="inline-flex items-center gap-1.5 rounded bg-emerald-500/10 px-2 py-0.5 font-mono text-emerald-300">
                      {fileType === 'csv' ? (
                        <FileSpreadsheet className="h-3 w-3" />
                      ) : (
                        <FileText className="h-3 w-3" />
                      )}
                      {fileName}
                      {fileType === 'csv' && (
                        <span className="rounded bg-emerald-500/15 px-1 text-[10px] tracking-wide text-emerald-200">
                          RFC-4180
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={onClearFile}
                        className="ml-1 cursor-pointer text-slate-400 hover:text-slate-200"
                        aria-label="Clear file tag"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ) : (
                    <span className="font-mono text-slate-300">RAW_BUFFER.txt</span>
                  )}
                </div>
                <div className="font-mono text-slate-500">
                  {lineCount} lines • {inputText.length.toLocaleString()} chars
                </div>
              </div>

              <textarea
                value={inputText}
                onChange={(e) => onInputChange(e.target.value)}
                aria-label="Raw input buffer"
                placeholder="Paste raw application logs, support tickets, resumes, or CSV rows here..."
                spellCheck={false}
                className="h-48 w-full resize-y bg-transparent p-3 font-mono text-xs leading-relaxed text-slate-200 placeholder:text-slate-600 focus:outline-none sm:text-[13px]"
              />
            </div>
          </div>

          {/* Drag-and-Drop Zone */}
          <motion.div
            whileHover={{ borderColor: 'rgba(148, 163, 184, 0.5)' }}
            animate={{ scale: isDragging ? 1.015 : 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click()
            }}
            className={cn(
              'flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-4 text-center transition-all lg:col-span-3',
              isDragging
                ? 'border-emerald-400 bg-emerald-500/10 shadow-inner shadow-emerald-500/15'
                : 'border-[#1E293B] bg-[#070B14]/70 hover:bg-[#070B14]'
            )}
          >
            <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full border border-[#1E293B] bg-[#0F172A]">
              <UploadCloud
                className={cn('h-5 w-5', isDragging ? 'text-emerald-400' : 'text-slate-400')}
              />
            </div>
            <p className="text-xs font-medium text-slate-200">
              {isDragging ? 'Drop file to sanitize' : 'Drag & drop .txt or .csv'}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Preserves CSV quoting &amp; delimiters locally
            </p>
            <AnimatePresence>
              {fileError && (
                <motion.p
                  role="alert"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-2 text-[11px] font-medium text-rose-400"
                >
                  {fileError}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Entity Category Toggle Switches */}
        <div className="mt-4 border-t border-[#1E293B] pt-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Active PII Detectors
              </span>
              <motion.span
                key={enabledCount}
                initial={{ scale: 1.12 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                className={cn('rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold', counterTone)}
              >
                {enabledCount}/{ALL_PII_CATEGORIES.length} ON
              </motion.span>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-[11px] text-slate-500 sm:inline">
                {allEnabled
                  ? 'Toggle categories to update redaction live'
                  : 'Detectors that are OFF pass their values through unredacted'}
              </span>
              <button
                type="button"
                onClick={() => onToggleAllCategories(!allEnabled)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#1E293B] bg-[#070B14] px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
              >
                <CheckCheck className="h-3 w-3 text-emerald-400" />
                {allEnabled ? 'Disable All' : 'Enable All'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {ALL_PII_CATEGORIES.map((category) => {
              const meta = PII_CATEGORIES[category]
              const enabled = enabledCategories[category]
              const count = countsByCategory[category]
              return (
                <Tooltip key={category}>
                  <TooltipTrigger asChild>
                    <label
                      className={cn(
                        'flex cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3 py-2.5 transition-all select-none',
                        enabled
                          ? count > 0
                            ? 'border-slate-700 bg-[#070B14] shadow-sm shadow-black/25 hover:border-slate-500'
                            : 'border-[#1E293B] bg-[#070B14] hover:border-slate-600'
                          : 'border-[#1E293B]/50 bg-[#070B14]/40 opacity-55 hover:opacity-80'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              'h-2 w-2 shrink-0 rounded-full transition-transform',
                              enabled ? meta.dotClass : 'bg-slate-600',
                              enabled && count > 0 && 'scale-110'
                            )}
                          />
                          <span className="truncate text-xs font-semibold text-slate-100">
                            {meta.label}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
                          {enabled ? (
                            <span className={cn(count > 0 && 'font-semibold text-slate-200')}>
                              {count} {count === 1 ? 'match' : 'matches'}
                            </span>
                          ) : (
                            <span className="font-semibold text-amber-400/90">OFF · not scanned</span>
                          )}
                        </div>
                      </div>
                      <Switch
                        checked={enabled}
                        onCheckedChange={() => onToggleCategory(category)}
                        aria-label={`Toggle ${meta.label} detection`}
                      />
                    </label>
                  </TooltipTrigger>
                  <TooltipContent>
                    <div className="space-y-0.5">
                      <div className="font-semibold text-slate-100">{meta.label}</div>
                      <div className="text-slate-400">{meta.description}</div>
                      {!enabled && (
                        <div className="pt-0.5 text-amber-300">
                          Off — these values stay in the output as-is.
                        </div>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        </div>
      </Panel>
    </TooltipProvider>
  )
}

import { useDeferredValue, useMemo, useState } from 'react'
import { motion, AnimatePresence, MotionConfig, type Variants } from 'framer-motion'
import { CheckCircle2, Shield } from 'lucide-react'
import { HeroHeader } from '@/components/HeroHeader'
import { InputWorkspace } from '@/components/InputWorkspace'
import { RedactionControls } from '@/components/RedactionControls'
import { AuditMetricsStrip } from '@/components/AuditMetricsStrip'
import { DiffWorkbench } from '@/components/DiffWorkbench'
import { SAMPLE_NOISY_DATA } from '@/data/sampleData'
import {
  DEFAULT_ENABLED_CATEGORIES,
  PseudonymDictionary,
  analyzeAndRedactPii,
  sanitizeCsvPreservingStructure,
  type EnabledCategories,
  type PiiCategory,
  type RedactionMode,
} from '@/utils/piiEngine'

// Panels spring in one after another. Under `reducedMotion="user"` the y-offset is skipped
// and only a quick opacity fade remains.
const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
}

const panelVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 28 } },
}

export function App() {
  const [inputText, setInputText] = useState<string>(SAMPLE_NOISY_DATA)
  const [fileName, setFileName] = useState<string | null>(null)
  const [fileType, setFileType] = useState<'txt' | 'csv' | null>(null)
  const [enabledCategories, setEnabledCategories] = useState<EnabledCategories>(
    DEFAULT_ENABLED_CATEGORIES
  )
  const [mode, setMode] = useState<RedactionMode>('FULL')
  const [copied, setCopied] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [scanPulseKey, setScanPulseKey] = useState(0)

  const deferredInputText = useDeferredValue(inputText)
  const [dictionary, setDictionary] = useState<PseudonymDictionary>(() => new PseudonymDictionary())

  const showToast = (msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev))
    }, 2600)
  }

  const result = useMemo(
    () => analyzeAndRedactPii(deferredInputText, enabledCategories, mode, dictionary),
    [deferredInputText, enabledCategories, mode, dictionary]
  )

  const triggerPulse = () => setScanPulseKey((k) => k + 1)

  const handleInputChange = (value: string) => {
    setInputText(value)
    triggerPulse()
  }

  const handleToggleCategory = (category: PiiCategory) => {
    setEnabledCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }))
    triggerPulse()
  }

  const handleToggleAllCategories = (enable: boolean) => {
    setEnabledCategories({
      EMAIL: enable,
      PHONE: enable,
      IP_ADDRESS: enable,
      INDIAN_PAN: enable,
      INDIAN_AADHAAR: enable,
      CREDIT_CARD: enable,
    })
    triggerPulse()
  }

  const handleLoadSample = () => {
    setFileName(null)
    setFileType(null)
    setInputText(SAMPLE_NOISY_DATA)
    showToast('Loaded realistic sample logs & KYC payload locally')
  }

  const handleFileLoaded = (content: string, name: string, type: 'txt' | 'csv') => {
    setFileName(name)
    setFileType(type)
    setInputText(content)
    showToast(`Loaded ${name} into local browser memory`)
  }

  const handleCopy = async () => {
    if (!result.sanitizedText) return
    try {
      await navigator.clipboard.writeText(result.sanitizedText)
      setCopied(true)
      showToast('Sanitized output copied to clipboard')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      showToast('Clipboard permission denied by browser')
    }
  }

  const handleDownload = () => {
    if (!inputText) return
    const isCsv = fileType === 'csv'
    const exportContent = isCsv
      ? sanitizeCsvPreservingStructure(inputText, enabledCategories, mode, dictionary)
      : result.sanitizedText

    const blob = new Blob([exportContent], {
      type: isCsv ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const baseName = fileName ? fileName.replace(/\.(csv|txt|log)$/i, '') : 'redactpulse-sanitized'
    link.href = url
    link.download = `${baseName}-sanitized.${isCsv ? 'csv' : 'txt'}`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    showToast(`Exported ${link.download} locally`)
  }

  const handleClearAndWipe = () => {
    dictionary.clear()
    setDictionary(new PseudonymDictionary())
    setInputText('')
    setFileName(null)
    setFileType(null)
    setCopied(false)
    showToast('Browser memory & pseudonym dictionary wiped')
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#070B14] text-slate-100">
        <HeroHeader scanPulseKey={scanPulseKey} />

        <motion.main
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8"
        >
          <motion.div variants={panelVariants}>
          <InputWorkspace
            inputText={inputText}
            onInputChange={handleInputChange}
            fileName={fileName}
            fileType={fileType}
            onFileLoaded={handleFileLoaded}
            onClearFile={() => {
              setFileName(null)
              setFileType(null)
            }}
            onLoadSample={handleLoadSample}
            enabledCategories={enabledCategories}
            onToggleCategory={handleToggleCategory}
            onToggleAllCategories={handleToggleAllCategories}
            countsByCategory={result.countsByCategory}
          />
          </motion.div>

          <motion.div variants={panelVariants}>
            <AuditMetricsStrip
              result={result}
              enabledCategories={enabledCategories}
              scanPulseKey={scanPulseKey}
            />
          </motion.div>

          <motion.div variants={panelVariants}>
          <RedactionControls
            mode={mode}
            onModeChange={(nextMode) => {
              setMode(nextMode)
              triggerPulse()
            }}
            pseudonymMappings={result.pseudonymMappings}
            hasContent={inputText.length > 0}
            fileType={fileType}
            copied={copied}
            onCopy={handleCopy}
            onDownload={handleDownload}
            onClearAndWipe={handleClearAndWipe}
          />
          </motion.div>

          <motion.div variants={panelVariants}>
            <DiffWorkbench result={result} enabledCategories={enabledCategories} mode={mode} />
          </motion.div>

          <footer className="flex flex-col items-center justify-between gap-2 border-t border-[#1E293B] pt-4 text-xs text-slate-500 sm:flex-row">
            <div className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-emerald-500" />
              <span>RedactPulse processes your text 100% in browser memory. No uploads, no analytics.</span>
            </div>
            <span className="font-mono text-[11px] text-slate-600">
              Luhn Mod-10 • RFC-4180 CSV Safe • Deterministic Session Map
            </span>
          </footer>
        </motion.main>

        {/* Framer Motion Toast Feedback */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-emerald-200 shadow-2xl shadow-black/60"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}

export default App

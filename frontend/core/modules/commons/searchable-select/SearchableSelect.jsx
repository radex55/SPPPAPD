import { createPortal } from 'react-dom'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import './SearchableSelect.css'

const EMPTY_OPTIONS = []

function normalizeOption(option) {
  if (typeof option === 'string' || typeof option === 'number') {
    const value = String(option)
    return { value, label: value }
  }
  if (!option || option.value === undefined && option.id === undefined) return null
  return {
    value: String(option.value ?? option.id),
    label: String(option.label ?? option.nama ?? option.name ?? option.value ?? option.id),
  }
}

function optionsFromResponse(response) {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.items)) return response.items
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.data?.items)) return response.data.items
  return []
}

export default function SearchableSelect({
  id,
  value = '',
  options = EMPTY_OPTIONS,
  loadOptions,
  initialOption,
  onChange,
  placeholder = 'Cari atau pilih…',
  disabled = false,
  invalid = false,
  required = false,
  autoFocus = false,
  describedBy,
  onBlur,
}) {
  const generatedId = useId()
  const inputId = id || `searchable-select-${generatedId}`
  const listboxId = `${inputId}-listbox`
  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const listboxRef = useRef(null)
  const requestId = useRef(0)
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(null)
  const [query, setQuery] = useState('')
  const [loadedOptions, setLoadedOptions] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const normalizedOptions = useMemo(() => {
    const source = loadedOptions ?? options
    return source.map(normalizeOption).filter(Boolean)
  }, [loadedOptions, options])
  const initial = normalizeOption(initialOption)
  const selected = normalizedOptions.find((option) => option.value === String(value))
    || (initial && initial.value === String(value) ? initial : null)
  const filteredOptions = normalizedOptions.filter((option) => !loadOptions || option.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))

  function openList() {
    if (disabled || open) return
    setOpen(true)
    setPosition(null)
    setQuery(selected?.label || '')
    setActiveIndex(0)
  }

  useEffect(() => {
    if (!open || !loadOptions) return undefined
    let active = true
    const currentRequest = ++requestId.current
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setLoadError('')
      try {
        const response = await loadOptions(query.trim())
        if (active && currentRequest === requestId.current) setLoadedOptions(optionsFromResponse(response))
      } catch {
        if (active && currentRequest === requestId.current) setLoadError('Pilihan gagal dimuat. Tutup lalu coba lagi.')
      } finally {
        if (active && currentRequest === requestId.current) setLoading(false)
      }
    }, query.trim() ? 250 : 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [open, query, loadOptions])

  function selectOption(option) {
    onChange(option.value)
    setQuery(option.label)
    setOpen(false)
    setPosition(null)
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) openList()
      else setActiveIndex((index) => Math.min(index + 1, Math.max(filteredOptions.length - 1, 0)))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && open && filteredOptions[activeIndex]) {
      event.preventDefault()
      selectOption(filteredOptions[activeIndex])
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
      setPosition(null)
      setQuery(selected?.label || '')
    }
  }

  useEffect(() => {
    if (!open) return undefined
    let frame = 0
    const updatePosition = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        const anchor = inputRef.current?.getBoundingClientRect()
        if (!anchor) return
        const contentHeight = listboxRef.current?.scrollHeight || 240
        const below = window.innerHeight - anchor.bottom - 8
        const above = anchor.top - 8
        const opensAbove = below < Math.min(contentHeight, 150) && above > below
        const maxHeight = Math.max(80, Math.min(240, opensAbove ? above : below))
        const actualHeight = Math.min(contentHeight, maxHeight)
        const top = opensAbove ? Math.max(8, anchor.top - actualHeight - 4) : Math.min(anchor.bottom + 4, window.innerHeight - maxHeight - 8)
        const left = Math.max(8, Math.min(anchor.left, window.innerWidth - anchor.width - 8))
        setPosition({ top, left, width: anchor.width, maxHeight })
      })
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, loading, loadError, filteredOptions.length])

  useEffect(() => {
    if (!open) return undefined
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target) && !listboxRef.current?.contains(event.target)) {
        setOpen(false)
        setPosition(null)
        setQuery(selected?.label || '')
        onBlur?.()
      }
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [open, selected?.label, onBlur])

  const dropdownStyle = position
    ? { ...position, position: 'fixed', zIndex: 1100 }
    : { position: 'fixed', top: 0, left: 0, width: 0, visibility: 'hidden', zIndex: 1100 }

  return <div ref={rootRef} className={`searchable-select ${open ? 'is-open' : ''}`}>
    <input
      ref={inputRef}
      id={inputId}
      className="searchable-select__input"
      type="text"
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={open}
      aria-controls={listboxId}
      aria-activedescendant={open && filteredOptions[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined}
      aria-invalid={invalid}
      aria-required={required}
      aria-describedby={describedBy}
      aria-busy={loading}
      autoFocus={autoFocus}
      autoComplete="off"
      spellCheck="false"
      disabled={disabled}
      placeholder={placeholder}
      value={open ? query : selected?.label || ''}
      onFocus={openList}
      onClick={openList}
      onChange={(event) => {
        setQuery(event.target.value)
        setOpen(true)
        setActiveIndex(0)
        if (value) onChange('')
      }}
      onKeyDown={handleKeyDown}
      onBlur={() => { if (!open) onBlur?.() }}
    />
    <span className="searchable-select__chevron" aria-hidden="true">▾</span>
    {open && createPortal(<div ref={listboxRef} id={listboxId} className="searchable-select__listbox" role="listbox" aria-label="Pilihan" style={dropdownStyle}>
      {loading && <div className="searchable-select__message" role="status">Memuat pilihan…</div>}
      {!loading && loadError && <div className="searchable-select__message searchable-select__message--error" role="alert">{loadError}</div>}
      {!loading && !loadError && filteredOptions.length === 0 && <div className="searchable-select__message">Tidak ada pilihan yang cocok.</div>}
      {!loading && !loadError && filteredOptions.map((option, index) => <div
        id={`${listboxId}-option-${index}`}
        className={`searchable-select__option ${index === activeIndex ? 'is-active' : ''}`}
        key={option.value}
        role="option"
        aria-selected={option.value === String(value)}
        onMouseEnter={() => setActiveIndex(index)}
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => selectOption(option)}
      >{option.label}</div>)}
    </div>, document.body)}
  </div>
}

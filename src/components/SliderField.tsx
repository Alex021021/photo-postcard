interface SliderFieldProps {
  label: string
  min: number
  max: number
  value: number
  display: string
  onChange: (value: number) => void
}

export function SliderField({ label, min, max, value, display, onChange }: SliderFieldProps) {
  return (
    <label className="slider">
      <span className="slider-top">
        <span>{label}</span>
        <span className="slider-value">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

export function formatSlider(key: string, value: number): string {
  if (key === 'exposure') {
    const ev = value / 50
    return `${ev > 0 ? '+' : ''}${ev.toFixed(1)} EV`
  }
  if (key === 'sharpness' || key === 'vignette') return String(value)
  return `${value > 0 ? '+' : ''}${value}`
}

import { useState } from 'react'

const API = import.meta.env.VITE_API_URL || ''

function hexToBlob(hex) {
  const bytes = new Uint8Array(hex.match(/.{1,2}/g).map(b => parseInt(b, 16)))
  return new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  const [form, setForm] = useState({
    alumno: '',
    proyecto: '',
    fecha: new Date().toISOString().split('T')[0],
    nombre_tutor: 'Rafael Dena Salazar',
    nombre_lector: 'Rafael Dena Salazar',
    tipo: 'ambos'
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
    setSuccess('')
  }

  const handleSubmit = async () => {
    if (!form.alumno.trim() || !form.proyecto.trim()) {
      setError('El nombre del alumno y el proyecto son obligatorios.')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const res = await fetch(`${API}/generar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Error del servidor')
      }

      const data = await res.json()
      // Sin acentos: algunos navegadores descartan el nombre del archivo si lleva caracteres no ASCII
      const alumnoSlug = form.alumno.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_')

      if (data.tutor) {
        downloadBlob(hexToBlob(data.tutor), `Dictamen_TUTOR_${alumnoSlug}.docx`)
      }
      if (data.lector) {
        setTimeout(() => {
          downloadBlob(hexToBlob(data.lector), `Dictamen_LECTOR_${alumnoSlug}.docx`)
        }, 500)
      }

      const count = (data.tutor ? 1 : 0) + (data.lector ? 1 : 0)
      setSuccess(`✅ ${count} ${count > 1 ? 'dictámenes generados' : 'dictamen generado'} correctamente.`)
    } catch (e) {
      setError(e.message || 'Error al generar los dictámenes.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setForm({
      alumno: '',
      proyecto: '',
      fecha: new Date().toISOString().split('T')[0],
      nombre_tutor: '',
      nombre_lector: '',
      tipo: 'ambos'
    })
    setError('')
    setSuccess('')
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.logo}>UPN</div>
          <div>
            <h1 style={styles.title}>Generador de Dictámenes</h1>
            <p style={styles.subtitle}>Licenciatura en Educación e Innovación Pedagógica · Unidad 321 Zacatecas</p>
          </div>
        </div>

        {/* Form */}
        <div style={styles.form}>

          {/* Alumno */}
          <div style={styles.field}>
            <label style={styles.label}>Nombre completo del alumno/a <span style={styles.req}>*</span></label>
            <input
              style={styles.input}
              name="alumno"
              value={form.alumno}
              onChange={handleChange}
              placeholder="Ej. María González López"
            />
          </div>

          {/* Proyecto */}
          <div style={styles.field}>
            <label style={styles.label}>Nombre del proyecto de intervención <span style={styles.req}>*</span></label>
            <input
              style={styles.input}
              name="proyecto"
              value={form.proyecto}
              onChange={handleChange}
              placeholder="Ej. Intervención pedagógica en lectoescritura"
            />
          </div>

          {/* Fecha */}
          <div style={styles.field}>
            <label style={styles.label}>Fecha del dictamen</label>
            <input
              style={{ ...styles.input, maxWidth: 220 }}
              type="date"
              name="fecha"
              value={form.fecha}
              onChange={handleChange}
            />
          </div>

          {/* Tipo */}
          <div style={styles.field}>
            <label style={styles.label}>Tipo de dictamen</label>
            <div style={styles.radioGroup}>
              {[
                { value: 'ambos', label: '📄 Ambos (Tutor + Lector)' },
                { value: 'tutor', label: '👨‍🏫 Solo Tutor' },
                { value: 'lector', label: '📖 Solo Lector' }
              ].map(opt => (
                <label key={opt.value} style={styles.radioLabel}>
                  <input
                    type="radio"
                    name="tipo"
                    value={opt.value}
                    checked={form.tipo === opt.value}
                    onChange={handleChange}
                    style={{ marginRight: 8 }}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          {/* Nombres firmantes */}
          {(form.tipo === 'tutor' || form.tipo === 'ambos') && (
            <div style={styles.field}>
              <label style={styles.label}>Nombre del tutor (firmante)</label>
              <input
                style={styles.input}
                name="nombre_tutor"
                value={form.nombre_tutor}
                onChange={handleChange}
                placeholder="Psic. Rafael Dena Salazar"
              />
            </div>
          )}

          {(form.tipo === 'lector' || form.tipo === 'ambos') && (
            <div style={styles.field}>
              <label style={styles.label}>Nombre del lector (firmante)</label>
              <input
                style={styles.input}
                name="nombre_lector"
                value={form.nombre_lector}
                onChange={handleChange}
                placeholder="Psic. Rafael Dena Salazar"
              />
            </div>
          )}

          {/* Messages */}
          {error && <div style={styles.error}>{error}</div>}
          {success && <div style={styles.successBox}>{success}</div>}

          {/* Buttons */}
          <div style={styles.actions}>
            <button
              style={{ ...styles.btn, ...styles.btnPrimary, opacity: loading ? 0.7 : 1 }}
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? '⏳ Generando...' : '⬇️ Generar y Descargar'}
            </button>
            <button
              style={{ ...styles.btn, ...styles.btnSecondary }}
              onClick={handleReset}
              disabled={loading}
            >
              🔄 Limpiar
            </button>
          </div>

        </div>

        <div style={styles.footer}>
          UPN Unidad 321 · Zacatecas · Programa LEIP
        </div>
      </div>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #1a3a5c 0%, #2d6a9f 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px clamp(8px, 3vw, 16px)',
    fontFamily: "'Segoe UI', Arial, sans-serif"
  },
  card: {
    background: '#fff',
    borderRadius: 16,
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
    width: '100%',
    maxWidth: 680,
    overflow: 'hidden'
  },
  header: {
    background: 'linear-gradient(135deg, #1a3a5c, #2d6a9f)',
    padding: 'clamp(20px, 6vw, 28px) clamp(16px, 6vw, 32px)',
    display: 'flex',
    alignItems: 'center',
    gap: 'clamp(12px, 4vw, 20px)'
  },
  logo: {
    background: '#fff',
    color: '#1a3a5c',
    fontWeight: 800,
    fontSize: 22,
    borderRadius: 10,
    width: 56,
    height: 56,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  title: {
    color: '#fff',
    margin: 0,
    fontSize: 22,
    fontWeight: 700
  },
  subtitle: {
    color: 'rgba(255,255,255,0.8)',
    margin: '4px 0 0',
    fontSize: 13
  },
  form: {
    padding: 'clamp(20px, 6vw, 32px) clamp(16px, 6vw, 32px)'
  },
  field: {
    marginBottom: 22
  },
  label: {
    display: 'block',
    fontWeight: 600,
    color: '#1a3a5c',
    marginBottom: 8,
    fontSize: 14
  },
  req: {
    color: '#e53e3e'
  },
  input: {
    width: '100%',
    padding: '11px 14px',
    border: '2px solid #d1d9e6',
    borderRadius: 8,
    fontSize: 16, // 16px o más evita el zoom automático de iOS al enfocar
    color: '#2d3748',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s',
    background: '#f8fafc'
  },
  radioGroup: {
    display: 'flex',
    gap: 20,
    flexWrap: 'wrap'
  },
  radioLabel: {
    display: 'flex',
    alignItems: 'center',
    cursor: 'pointer',
    fontSize: 14,
    color: '#2d3748',
    fontWeight: 500
  },
  error: {
    background: '#fff5f5',
    border: '1px solid #fc8181',
    color: '#c53030',
    padding: '12px 16px',
    borderRadius: 8,
    marginBottom: 16,
    fontSize: 14
  },
  successBox: {
    background: '#f0fff4',
    border: '1px solid #68d391',
    color: '#276749',
    padding: '12px 16px',
    borderRadius: 8,
    marginBottom: 16,
    fontSize: 14,
    fontWeight: 600
  },
  actions: {
    display: 'flex',
    gap: 12,
    flexWrap: 'wrap',
    marginTop: 8
  },
  btn: {
    padding: '13px 28px',
    borderRadius: 8,
    border: 'none',
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  btnPrimary: {
    background: 'linear-gradient(135deg, #1a3a5c, #2d6a9f)',
    color: '#fff',
    flex: 1,
    minWidth: 200
  },
  btnSecondary: {
    background: '#f0f4f8',
    color: '#4a5568',
    minWidth: 120
  },
  footer: {
    borderTop: '1px solid #e2e8f0',
    padding: '16px clamp(16px, 6vw, 32px)',
    textAlign: 'center',
    color: '#718096',
    fontSize: 12
  }
}

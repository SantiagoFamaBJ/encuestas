'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'

const QUESTION_SECTIONS = [
  'Contenido del curso',
  'Docente',
  'Organización — Instalaciones',
  'Organización — Comunicación Digital',
  'Experiencia General',
]

export default function AdminPage() {
  const [authed, setAuthed] = useState(false)
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState(false)
  const [tab, setTab] = useState('respuestas')

  // Respuestas state
  const [data, setData] = useState([])
  const [filterCourse, setFilterCourse] = useState('')
  const [filterSort, setFilterSort] = useState('newest')
  const [loadingData, setLoadingData] = useState(false)

  // Preguntas state
  const [preguntas, setPreguntas] = useState([])
  const [loadingQ, setLoadingQ] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingQ, setEditingQ] = useState(null)
  const [formSeccion, setFormSeccion] = useState(QUESTION_SECTIONS[0])
  const [formTexto, setFormTexto] = useState('')
  const [formOrden, setFormOrden] = useState('')

  const COURSES = [
    'Sifontes | 6-8 de mayo',
    'Sinconegui y Bidevich | 14-15 de mayo',
    'Acosta | 11-12 de junio',
  ]

  const handleLogin = () => {
    if (password === 'dm2025') {
      setAuthed(true)
      setLoginError(false)
    } else {
      setLoginError(true)
    }
  }

  // Fetch respuestas
  const fetchData = async () => {
    setLoadingData(true)
    let query = supabase.from('respuestas').select('*')
    if (filterCourse) query = query.eq('curso', filterCourse)
    query = query.order('created_at', { ascending: filterSort === 'oldest' })
    const { data: rows } = await query
    setData(rows || [])
    setLoadingData(false)
  }

  // Fetch preguntas
  const fetchPreguntas = async () => {
    setLoadingQ(true)
    const { data: rows } = await supabase.from('preguntas').select('*').order('orden')
    setPreguntas(rows || [])
    setLoadingQ(false)
  }

  useEffect(() => {
    if (authed) {
      fetchData()
      fetchPreguntas()
    }
  }, [authed, filterCourse, filterSort])

  // CSV export
  const exportCSV = () => {
    if (!data.length) return
    const maxCols = Math.max(...data.map(r => r.respuestas.length))
    const headers = ['Fecha', 'Curso', ...Array.from({ length: maxCols }, (_, i) => `P${i+1}`), 'Comentario']
    const rows = data.map(r => [
      new Date(r.created_at).toLocaleString('es-AR'),
      r.curso,
      ...r.respuestas,
      r.comentario || ''
    ])
    const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'encuesta_dm.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const clearData = async () => {
    if (!confirm('¿Borrar TODAS las respuestas? Esta acción no se puede deshacer.')) return
    await supabase.from('respuestas').delete().neq('id', 0)
    fetchData()
  }

  // Questions CRUD
  const openAddForm = () => {
    setEditingQ(null)
    setFormSeccion(QUESTION_SECTIONS[0])
    setFormTexto('')
    setFormOrden(String((preguntas.length || 0) + 1))
    setShowForm(true)
  }

  const openEditForm = (q) => {
    setEditingQ(q)
    setFormSeccion(q.seccion)
    setFormTexto(q.texto)
    setFormOrden(String(q.orden))
    setShowForm(true)
  }

  const saveQuestion = async () => {
    if (!formTexto.trim()) return
    if (editingQ) {
      await supabase.from('preguntas').update({
        seccion: formSeccion,
        texto: formTexto.trim(),
        orden: parseInt(formOrden) || editingQ.orden
      }).eq('id', editingQ.id)
    } else {
      await supabase.from('preguntas').insert({
        seccion: formSeccion,
        texto: formTexto.trim(),
        orden: parseInt(formOrden) || preguntas.length + 1,
        activa: true
      })
    }
    setShowForm(false)
    fetchPreguntas()
  }

  const deleteQuestion = async (id) => {
    if (!confirm('¿Eliminar esta pregunta?')) return
    await supabase.from('preguntas').delete().eq('id', id)
    fetchPreguntas()
  }

  const toggleQuestion = async (q) => {
    await supabase.from('preguntas').update({ activa: !q.activa }).eq('id', q.id)
    fetchPreguntas()
  }

  // ===== LOGIN =====
  if (!authed) {
    return (
      <div className="admin-login-wrap">
        <div className="logo-wrap" style={{ marginBottom: 20 }}>
          <Image src="/logo.png" alt="Dental Medrano Training" width={220} height={60} style={{ objectFit: 'contain' }} />
        </div>
        <h2>Panel de Administración</h2>
        <p>Ingresá la contraseña para continuar</p>
        <input
          type="password"
          className="admin-input"
          placeholder="Contraseña"
          value={password}
          onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLogin()}
        />
        <button className="login-btn" onClick={handleLogin}>Ingresar</button>
        {loginError && <p className="login-error">Contraseña incorrecta</p>}
      </div>
    )
  }

  // ===== Stats =====
  const overallAvg = data.length
    ? (data.reduce((acc, r) => acc + r.respuestas.reduce((a, b) => a + b, 0) / r.respuestas.length, 0) / data.length).toFixed(1)
    : '—'

  return (
    <div className="admin-wrap">
      {/* Header */}
      <div className="admin-header">
        <div className="admin-header-left">
          <Image src="/logo.png" alt="Dental Medrano Training" width={180} height={50} style={{ objectFit: 'contain' }} />
          <h1>Panel de Respuestas</h1>
        </div>
        <div className="admin-btns">
          {tab === 'respuestas' && (
            <>
              <button className="btn-outline" onClick={exportCSV}>⬇ Exportar CSV</button>
              <button className="btn-danger" onClick={clearData}>🗑 Borrar todo</button>
            </>
          )}
          <button className="btn-outline" onClick={() => setAuthed(false)}>← Salir</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="admin-tabs">
        <button className={`tab-btn ${tab === 'respuestas' ? 'active' : ''}`} onClick={() => setTab('respuestas')}>
          Respuestas
        </button>
        <button className={`tab-btn ${tab === 'preguntas' ? 'active' : ''}`} onClick={() => setTab('preguntas')}>
          Preguntas
        </button>
      </div>

      {/* ===== TAB: RESPUESTAS ===== */}
      {tab === 'respuestas' && (
        <>
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-num">{data.length}</div><div className="stat-label">Respuestas</div></div>
            <div className="stat-card"><div className="stat-num">{overallAvg}</div><div className="stat-label">Promedio general</div></div>
            <div className="stat-card"><div className="stat-num">{data.filter(r => r.comentario).length}</div><div className="stat-label">Con comentarios</div></div>
          </div>

          <div className="filter-row">
            <select className="filter-select" value={filterCourse} onChange={e => setFilterCourse(e.target.value)}>
              <option value="">Todos los cursos</option>
              {COURSES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="filter-select" value={filterSort} onChange={e => setFilterSort(e.target.value)}>
              <option value="newest">Más recientes primero</option>
              <option value="oldest">Más antiguas primero</option>
            </select>
          </div>

          {/* Averages */}
          {data.length > 0 && preguntas.length > 0 && (
            <>
              <p className="avg-section-title">Promedios por pregunta</p>
              <div className="avg-grid">
                {preguntas.filter(q => q.activa).map((q, i) => {
                  const vals = data.map(r => r.respuestas[i]).filter(v => v !== undefined)
                  if (!vals.length) return null
                  const avg = vals.reduce((a, b) => a + b, 0) / vals.length
                  return (
                    <div className="avg-row" key={q.id}>
                      <div className="avg-qnum">{q.orden}</div>
                      <div className="avg-qtext">{q.texto}</div>
                      <div className="avg-bar-wrap">
                        <div className="avg-bar" style={{ width: `${(avg / 10 * 100).toFixed(0)}%` }} />
                      </div>
                      <div className="avg-val">{avg.toFixed(1)}</div>
                    </div>
                  )
                })}
              </div>
            </>
          )}

          <p className="resp-title">Respuestas individuales</p>
          {loadingData && <p className="no-data">Cargando...</p>}
          {!loadingData && !data.length && <p className="no-data">No hay respuestas todavía.</p>}
          {data.map(r => (
            <div className="response-card" key={r.id}>
              <div className="response-meta">
                📅 {new Date(r.created_at).toLocaleString('es-AR')} &nbsp;|&nbsp; 🎓 {r.curso}
              </div>
              <div className="response-scores">
                {r.respuestas.map((v, i) => (
                  <span className="score-pill" key={i}>{i + 1}. {v}</span>
                ))}
              </div>
              {r.comentario && <div className="response-comment">"{r.comentario}"</div>}
            </div>
          ))}
        </>
      )}

      {/* ===== TAB: PREGUNTAS ===== */}
      {tab === 'preguntas' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <p className="resp-title" style={{ margin: 0 }}>Gestión de preguntas</p>
            <button className="btn-outline" onClick={openAddForm}>+ Nueva pregunta</button>
          </div>

          {loadingQ && <p className="no-data">Cargando...</p>}

          {preguntas.map(q => (
            <div className={`question-item ${!q.activa ? 'inactive' : ''}`} key={q.id}>
              <div className="q-orden">{q.orden}</div>
              <div className="q-body">
                <div className="q-seccion">{q.seccion}</div>
                <div className="q-texto">{q.texto}</div>
              </div>
              <div className="q-actions">
                <button className="q-btn q-btn-edit" onClick={() => openEditForm(q)}>Editar</button>
                <button className="q-btn q-btn-toggle" onClick={() => toggleQuestion(q)}>
                  {q.activa ? 'Ocultar' : 'Mostrar'}
                </button>
                <button className="q-btn q-btn-del" onClick={() => deleteQuestion(q.id)}>Eliminar</button>
              </div>
            </div>
          ))}

          {showForm && (
            <div className="add-question-form">
              <h3>{editingQ ? 'Editar pregunta' : 'Nueva pregunta'}</h3>
              <div className="form-row">
                <label className="form-label">Sección</label>
                <select className="form-select" value={formSeccion} onChange={e => setFormSeccion(e.target.value)}>
                  {QUESTION_SECTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-row">
                <label className="form-label">Orden</label>
                <input className="form-input" type="number" value={formOrden} onChange={e => setFormOrden(e.target.value)} />
              </div>
              <div className="form-row">
                <label className="form-label">Texto de la pregunta</label>
                <textarea className="form-textarea" value={formTexto} onChange={e => setFormTexto(e.target.value)} placeholder="¿Cómo calificarías...?" />
              </div>
              <div className="form-actions">
                <button className="btn-save" onClick={saveQuestion}>Guardar</button>
                <button className="btn-cancel" onClick={() => setShowForm(false)}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

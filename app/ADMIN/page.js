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

  const [data, setData] = useState([])
  const [filterCourse, setFilterCourse] = useState('')
  const [filterSort, setFilterSort] = useState('newest')
  const [loadingData, setLoadingData] = useState(false)

  const [preguntas, setPreguntas] = useState([])
  const [loadingQ, setLoadingQ] = useState(false)
  const [showQForm, setShowQForm] = useState(false)
  const [editingQ, setEditingQ] = useState(null)
  const [formSeccion, setFormSeccion] = useState(QUESTION_SECTIONS[0])
  const [formTexto, setFormTexto] = useState('')
  const [formOrden, setFormOrden] = useState('')
  const [formMin, setFormMin] = useState('Poco satisfecho')
  const [formMax, setFormMax] = useState('Muy satisfecho')

  const [cursos, setCursos] = useState([])
  const [loadingC, setLoadingC] = useState(false)
  const [showCForm, setShowCForm] = useState(false)
  const [editingC, setEditingC] = useState(null)
  const [formCursoNombre, setFormCursoNombre] = useState('')
  const [formCursoOrden, setFormCursoOrden] = useState('')

  const [campos, setCampos] = useState([])
  const [loadingCampos, setLoadingCampos] = useState(false)
  const [showCampoForm, setShowCampoForm] = useState(false)
  const [editingCampo, setEditingCampo] = useState(null)
  const [formCampoLabel, setFormCampoLabel] = useState('')
  const [formCampoPlaceholder, setFormCampoPlaceholder] = useState('')
  const [formCampoOrden, setFormCampoOrden] = useState('')
  const [formCampoObligatorio, setFormCampoObligatorio] = useState(false)

  const handleLogin = async () => {
    if ((await fetch("/api/admin-login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: password }) })).ok) { setAuthed(true); setLoginError(false) }
    else setLoginError(true)
  }

  const fetchData = async () => {
    setLoadingData(true)
    let query = supabase.from('respuestas').select('*')
    if (filterCourse) query = query.eq('curso', filterCourse)
    query = query.order('created_at', { ascending: filterSort === 'oldest' })
    const { data: rows } = await query
    setData(rows || [])
    setLoadingData(false)
  }

  const fetchPreguntas = async () => {
    setLoadingQ(true)
    const { data: rows } = await supabase.from('preguntas').select('*').order('orden')
    setPreguntas(rows || [])
    setLoadingQ(false)
  }

  const fetchCursos = async () => {
    setLoadingC(true)
    const { data: rows } = await supabase.from('cursos').select('*').order('orden')
    setCursos(rows || [])
    setLoadingC(false)
  }

  const fetchCampos = async () => {
    setLoadingCampos(true)
    const { data: rows } = await supabase.from('campos_texto').select('*').order('orden')
    setCampos(rows || [])
    setLoadingCampos(false)
  }

  useEffect(() => {
    if (authed) { fetchData(); fetchPreguntas(); fetchCursos(); fetchCampos() }
  }, [authed, filterCourse, filterSort])

  const exportCSV = () => {
    if (!data.length) return
    const maxCols = Math.max(...data.map(r => r.respuestas.length))
    const campoLabels = campos.map(c => c.label)
    const headers = ['Fecha', 'Curso', ...Array.from({ length: maxCols }, (_, i) => `P${i+1}`), ...campoLabels]
    const rows = data.map(r => {
      const textos = campos.map(c => r.respuestas_texto?.[c.id]?.valor || '')
      return [new Date(r.created_at).toLocaleString('es-AR'), r.curso, ...r.respuestas, ...textos]
    })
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

  const overallAvg = data.length
    ? (data.reduce((acc, r) => acc + r.respuestas.reduce((a, b) => a + b, 0) / r.respuestas.length, 0) / data.length).toFixed(1)
    : '—'

  const porCurso = cursos.map(c => {
    const rows = data.filter(r => r.curso === c.nombre)
    const avg = rows.length
      ? (rows.reduce((acc, r) => acc + r.respuestas.reduce((a, b) => a + b, 0) / r.respuestas.length, 0) / rows.length).toFixed(1)
      : '—'
    return { nombre: c.nombre, count: rows.length, avg }
  })

  // Preguntas CRUD
  const openAddQ = () => {
    setEditingQ(null); setFormSeccion(QUESTION_SECTIONS[0]); setFormTexto('')
    setFormOrden(String((preguntas.length || 0) + 1))
    setFormMin('Poco satisfecho'); setFormMax('Muy satisfecho'); setShowQForm(true)
  }
  const openEditQ = (q) => {
    setEditingQ(q); setFormSeccion(q.seccion); setFormTexto(q.texto)
    setFormOrden(String(q.orden)); setFormMin(q.etiqueta_min || 'Poco satisfecho')
    setFormMax(q.etiqueta_max || 'Muy satisfecho'); setShowQForm(true)
  }
  const saveQuestion = async () => {
    if (!formTexto.trim()) return
    const payload = { seccion: formSeccion, texto: formTexto.trim(), orden: parseInt(formOrden) || preguntas.length + 1, etiqueta_min: formMin.trim(), etiqueta_max: formMax.trim() }
    if (editingQ) await supabase.from('preguntas').update(payload).eq('id', editingQ.id)
    else await supabase.from('preguntas').insert({ ...payload, activa: true })
    setShowQForm(false); fetchPreguntas()
  }
  const deleteQuestion = async (id) => {
    if (!confirm('¿Eliminar esta pregunta?')) return
    await supabase.from('preguntas').delete().eq('id', id); fetchPreguntas()
  }
  const toggleQuestion = async (q) => {
    await supabase.from('preguntas').update({ activa: !q.activa }).eq('id', q.id); fetchPreguntas()
  }

  // Cursos CRUD
  const openAddC = () => {
    setEditingC(null); setFormCursoNombre('')
    setFormCursoOrden(String((cursos.length || 0) + 1)); setShowCForm(true)
  }
  const openEditC = (c) => {
    setEditingC(c); setFormCursoNombre(c.nombre); setFormCursoOrden(String(c.orden)); setShowCForm(true)
  }
  const saveCurso = async () => {
    if (!formCursoNombre.trim()) return
    const payload = { nombre: formCursoNombre.trim(), orden: parseInt(formCursoOrden) || cursos.length + 1 }
    if (editingC) await supabase.from('cursos').update(payload).eq('id', editingC.id)
    else await supabase.from('cursos').insert({ ...payload, activo: true })
    setShowCForm(false); fetchCursos()
  }
  const deleteCurso = async (id) => {
    if (!confirm('¿Eliminar este curso?')) return
    await supabase.from('cursos').delete().eq('id', id); fetchCursos()
  }
  const toggleCurso = async (c) => {
    await supabase.from('cursos').update({ activo: !c.activo }).eq('id', c.id); fetchCursos()
  }

  // Campos texto CRUD
  const openAddCampo = () => {
    setEditingCampo(null); setFormCampoLabel(''); setFormCampoPlaceholder('')
    setFormCampoOrden(String((campos.length || 0) + 1)); setFormCampoObligatorio(false); setShowCampoForm(true)
  }
  const openEditCampo = (c) => {
    setEditingCampo(c); setFormCampoLabel(c.label); setFormCampoPlaceholder(c.placeholder)
    setFormCampoOrden(String(c.orden)); setFormCampoObligatorio(c.obligatorio); setShowCampoForm(true)
  }
  const saveCampo = async () => {
    if (!formCampoLabel.trim()) return
    const payload = { label: formCampoLabel.trim(), placeholder: formCampoPlaceholder.trim(), orden: parseInt(formCampoOrden) || campos.length + 1, obligatorio: formCampoObligatorio }
    if (editingCampo) await supabase.from('campos_texto').update(payload).eq('id', editingCampo.id)
    else await supabase.from('campos_texto').insert({ ...payload, activo: true })
    setShowCampoForm(false); fetchCampos()
  }
  const deleteCampo = async (id) => {
    if (!confirm('¿Eliminar este campo?')) return
    await supabase.from('campos_texto').delete().eq('id', id); fetchCampos()
  }
  const toggleCampo = async (c) => {
    await supabase.from('campos_texto').update({ activo: !c.activo }).eq('id', c.id); fetchCampos()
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
        <input type="password" className="admin-input" placeholder="Contraseña"
          value={password} onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLogin()} />
        <button className="login-btn" onClick={handleLogin}>Ingresar</button>
        {loginError && <p className="login-error">Contraseña incorrecta</p>}
      </div>
    )
  }

  return (
    <div className="admin-wrap">
      <div className="admin-header">
        <div className="admin-header-left">
          <Image src="/logo.png" alt="Dental Medrano Training" width={180} height={50} style={{ objectFit: 'contain' }} />
          <h1>Panel de Administración</h1>
        </div>
        <div className="admin-btns">
          {tab === 'respuestas' && (
            <>
              <button className="btn-outline" onClick={exportCSV}>⬇ CSV</button>
              <button className="btn-danger" onClick={clearData}>🗑 Borrar</button>
            </>
          )}
          <button className="btn-outline" onClick={() => setAuthed(false)}>← Salir</button>
        </div>
      </div>

      <div className="admin-tabs">
        <button className={`tab-btn ${tab === 'respuestas' ? 'active' : ''}`} onClick={() => setTab('respuestas')}>Respuestas</button>
        <button className={`tab-btn ${tab === 'preguntas' ? 'active' : ''}`} onClick={() => setTab('preguntas')}>Preguntas</button>
        <button className={`tab-btn ${tab === 'campos' ? 'active' : ''}`} onClick={() => setTab('campos')}>Campos texto</button>
        <button className={`tab-btn ${tab === 'cursos' ? 'active' : ''}`} onClick={() => setTab('cursos')}>Cursos</button>
      </div>

      {/* ===== RESPUESTAS ===== */}
      {tab === 'respuestas' && (
        <>
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-num">{data.length}</div><div className="stat-label">Total respuestas</div></div>
            <div className="stat-card"><div className="stat-num">{overallAvg}</div><div className="stat-label">Promedio general</div></div>
            <div className="stat-card"><div className="stat-num">{data.filter(r => Object.values(r.respuestas_texto || {}).some(v => v.valor)).length}</div><div className="stat-label">Con comentarios</div></div>
          </div>

          {porCurso.some(c => c.count > 0) && (
            <>
              <p className="avg-section-title">Respuestas por curso</p>
              <div className="curso-stats-grid">
                {porCurso.map(c => (
                  <div className="curso-stat-card" key={c.nombre}>
                    <div className="curso-stat-nombre">{c.nombre}</div>
                    <div className="curso-stat-row">
                      <span className="curso-stat-num">{c.count}</span>
                      <span className="curso-stat-label">respuestas</span>
                      <span className="curso-stat-sep">·</span>
                      <span className="curso-stat-num">{c.avg}</span>
                      <span className="curso-stat-label">promedio</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="filter-row">
            <select className="filter-select" value={filterCourse} onChange={e => setFilterCourse(e.target.value)}>
              <option value="">Todos los cursos</option>
              {cursos.map(c => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
            </select>
            <select className="filter-select" value={filterSort} onChange={e => setFilterSort(e.target.value)}>
              <option value="newest">Más recientes primero</option>
              <option value="oldest">Más antiguas primero</option>
            </select>
          </div>

          {data.length > 0 && preguntas.length > 0 && (
            <>
              <p className="avg-section-title">Promedios por pregunta {filterCourse ? `— ${filterCourse}` : '— todos los cursos'}</p>
              <div className="avg-grid">
                {preguntas.filter(q => q.activa).map((q, i) => {
                  const vals = data.map(r => r.respuestas[i]).filter(v => v !== undefined)
                  if (!vals.length) return null
                  const avg = vals.reduce((a, b) => a + b, 0) / vals.length
                  return (
                    <div className="avg-row" key={q.id}>
                      <div className="avg-qnum">{q.orden}</div>
                      <div className="avg-qtext">{q.texto}</div>
                      <div className="avg-bar-wrap"><div className="avg-bar" style={{ width: `${(avg / 5 * 100).toFixed(0)}%` }} /></div>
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
              <div className="response-meta">📅 {new Date(r.created_at).toLocaleString('es-AR')} &nbsp;|&nbsp; 🎓 {r.curso}</div>
              <div className="response-scores">
                {r.respuestas.map((v, i) => <span className="score-pill" key={i}>{i+1}. {v}</span>)}
              </div>
              {r.respuestas_texto && Object.values(r.respuestas_texto).map((t, i) => (
                t.valor ? (
                  <div key={i} style={{ marginTop: 6 }}>
                    <div style={{ fontSize: 11, color: '#aaa', marginBottom: 3 }}>{t.label}</div>
                    <div className="response-comment">"{t.valor}"</div>
                  </div>
                ) : null
              ))}
            </div>
          ))}
        </>
      )}

      {/* ===== PREGUNTAS ===== */}
      {tab === 'preguntas' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <p className="resp-title" style={{ margin: 0 }}>Gestión de preguntas</p>
            <button className="btn-outline" onClick={openAddQ}>+ Nueva</button>
          </div>
          {loadingQ && <p className="no-data">Cargando...</p>}
          {preguntas.map(q => (
            <div className={`question-item ${!q.activa ? 'inactive' : ''}`} key={q.id}>
              <div className="q-orden">{q.orden}</div>
              <div className="q-body">
                <div className="q-seccion">{q.seccion}</div>
                <div className="q-texto">{q.texto}</div>
                <div className="q-etiquetas">{q.etiqueta_min} · {q.etiqueta_max}</div>
              </div>
              <div className="q-actions">
                <button className="q-btn q-btn-edit" onClick={() => openEditQ(q)}>Editar</button>
                <button className="q-btn q-btn-toggle" onClick={() => toggleQuestion(q)}>{q.activa ? 'Ocultar' : 'Mostrar'}</button>
                <button className="q-btn q-btn-del" onClick={() => deleteQuestion(q.id)}>Eliminar</button>
              </div>
            </div>
          ))}
          {showQForm && (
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
                <label className="form-label">Texto</label>
                <textarea className="form-textarea" value={formTexto} onChange={e => setFormTexto(e.target.value)} placeholder="¿Cómo calificarías...?" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-row">
                  <label className="form-label">Etiqueta izquierda</label>
                  <input className="form-input" value={formMin} onChange={e => setFormMin(e.target.value)} />
                </div>
                <div className="form-row">
                  <label className="form-label">Etiqueta derecha</label>
                  <input className="form-input" value={formMax} onChange={e => setFormMax(e.target.value)} />
                </div>
              </div>
              <div className="form-actions">
                <button className="btn-save" onClick={saveQuestion}>Guardar</button>
                <button className="btn-cancel" onClick={() => setShowQForm(false)}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ===== CAMPOS TEXTO ===== */}
      {tab === 'campos' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <p className="resp-title" style={{ margin: 0 }}>Campos de texto libre</p>
            <button className="btn-outline" onClick={openAddCampo}>+ Nuevo</button>
          </div>
          {loadingCampos && <p className="no-data">Cargando...</p>}
          {campos.map(c => (
            <div className={`question-item ${!c.activo ? 'inactive' : ''}`} key={c.id}>
              <div className="q-orden">{c.orden}</div>
              <div className="q-body">
                <div className="q-texto">{c.label}</div>
                <div className="q-etiquetas">{c.placeholder}</div>
                {c.obligatorio && <div style={{ fontSize: 11, color: '#e85c0d', marginTop: 3 }}>Obligatorio</div>}
              </div>
              <div className="q-actions">
                <button className="q-btn q-btn-edit" onClick={() => openEditCampo(c)}>Editar</button>
                <button className="q-btn q-btn-toggle" onClick={() => toggleCampo(c)}>{c.activo ? 'Ocultar' : 'Mostrar'}</button>
                <button className="q-btn q-btn-del" onClick={() => deleteCampo(c.id)}>Eliminar</button>
              </div>
            </div>
          ))}
          {showCampoForm && (
            <div className="add-question-form">
              <h3>{editingCampo ? 'Editar campo' : 'Nuevo campo de texto'}</h3>
              <div className="form-row">
                <label className="form-label">Orden</label>
                <input className="form-input" type="number" value={formCampoOrden} onChange={e => setFormCampoOrden(e.target.value)} />
              </div>
              <div className="form-row">
                <label className="form-label">Label (título visible)</label>
                <input className="form-input" value={formCampoLabel} onChange={e => setFormCampoLabel(e.target.value)} placeholder="Ej: Sugerencias y comentarios" />
              </div>
              <div className="form-row">
                <label className="form-label">Placeholder (texto de ayuda)</label>
                <input className="form-input" value={formCampoPlaceholder} onChange={e => setFormCampoPlaceholder(e.target.value)} placeholder="Ej: Contanos qué podríamos mejorar..." />
              </div>
              <div className="form-row" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input type="checkbox" id="obligatorio" checked={formCampoObligatorio} onChange={e => setFormCampoObligatorio(e.target.checked)} />
                <label htmlFor="obligatorio" className="form-label" style={{ margin: 0 }}>Obligatorio</label>
              </div>
              <div className="form-actions">
                <button className="btn-save" onClick={saveCampo}>Guardar</button>
                <button className="btn-cancel" onClick={() => setShowCampoForm(false)}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ===== CURSOS ===== */}
      {tab === 'cursos' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <p className="resp-title" style={{ margin: 0 }}>Gestión de cursos</p>
            <button className="btn-outline" onClick={openAddC}>+ Nuevo</button>
          </div>
          {loadingC && <p className="no-data">Cargando...</p>}
          {cursos.map(c => (
            <div className={`question-item ${!c.activo ? 'inactive' : ''}`} key={c.id}>
              <div className="q-orden">{c.orden}</div>
              <div className="q-body"><div className="q-texto">{c.nombre}</div></div>
              <div className="q-actions">
                <button className="q-btn q-btn-edit" onClick={() => openEditC(c)}>Editar</button>
                <button className="q-btn q-btn-toggle" onClick={() => toggleCurso(c)}>{c.activo ? 'Ocultar' : 'Mostrar'}</button>
                <button className="q-btn q-btn-del" onClick={() => deleteCurso(c.id)}>Eliminar</button>
              </div>
            </div>
          ))}
          {showCForm && (
            <div className="add-question-form">
              <h3>{editingC ? 'Editar curso' : 'Nuevo curso'}</h3>
              <div className="form-row">
                <label className="form-label">Nombre del curso</label>
                <input className="form-input" value={formCursoNombre} onChange={e => setFormCursoNombre(e.target.value)} placeholder="Ej: García | 10-11 de julio" />
              </div>
              <div className="form-row">
                <label className="form-label">Orden</label>
                <input className="form-input" type="number" value={formCursoOrden} onChange={e => setFormCursoOrden(e.target.value)} />
              </div>
              <div className="form-actions">
                <button className="btn-save" onClick={saveCurso}>Guardar</button>
                <button className="btn-cancel" onClick={() => setShowCForm(false)}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

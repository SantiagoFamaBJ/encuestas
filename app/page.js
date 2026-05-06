'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'

export default function SurveyPage() {
  const [course, setCourse] = useState('')
  const [answers, setAnswers] = useState({})
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [questions, setQuestions] = useState([])
  const [cursos, setCursos] = useState([])

  useEffect(() => {
    supabase.from('preguntas').select('*').eq('activa', true).order('orden')
      .then(({ data }) => { if (data) setQuestions(data) })
    supabase.from('cursos').select('*').eq('activo', true).order('orden')
      .then(({ data }) => { if (data) setCursos(data) })
  }, [])

  const sections = questions.reduce((acc, q) => {
    if (!acc[q.seccion]) acc[q.seccion] = []
    acc[q.seccion].push(q)
    return acc
  }, {})

  const setAnswer = (id, val) => setAnswers(prev => ({ ...prev, [id]: val }))

  const answeredCount = questions.filter(q => answers[q.id]).length
  const totalCount = questions.length
  const progress = totalCount ? Math.round((answeredCount / totalCount) * 100) : 0

  const handleSubmit = async () => {
    if (!course) { setError('Por favor seleccioná tu curso.'); return }
    for (const q of questions) {
      if (!answers[q.id]) { setError('Por favor respondé todas las preguntas.'); return }
    }
    setError('')
    setLoading(true)
    const respuestas = questions.map(q => answers[q.id])
    const { error: dbError } = await supabase
      .from('respuestas')
      .insert({ curso: course, respuestas, comentario: comment || null })
    setLoading(false)
    if (dbError) { setError('Hubo un error al enviar. Intentá de nuevo.'); return }
    setSubmitted(true)
    window.scrollTo(0, 0)
  }

  // ===== THANKS =====
  if (submitted) {
    return (
      <div style={{ minHeight: '100vh', background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
        <div style={{ background: '#fff', borderRadius: 20, padding: '40px 28px', maxWidth: 460, width: '100%', textAlign: 'center', border: '2px solid #e85c0d', boxShadow: '0 4px 24px rgba(232,92,13,0.12)' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
            <Image src="/logo.png" alt="Dental Medrano Training" width={240} height={65} style={{ objectFit: 'contain' }} />
          </div>
          <div style={{ fontSize: 40, marginBottom: 16 }}>🎉</div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: '#e85c0d', marginBottom: 16, lineHeight: 1.3 }}>
            ¡Muchas gracias por tu respuesta!
          </h2>
          <p style={{ fontSize: 15, color: '#444', lineHeight: 1.8 }}>
            Tu opinión es muy valiosa para nosotros y nos ayuda a seguir creciendo.<br /><br />
            Fue un placer compartir este camino de aprendizaje con vos.
          </p>
          <p style={{ fontSize: 16, fontWeight: 700, color: '#e85c0d', marginTop: 16 }}>
            ¡Te esperamos en nuestros próximos cursos!
          </p>
        </div>
      </div>
    )
  }

  // ===== SURVEY =====
  return (
    <div className={`survey-wrap ${totalCount > 0 ? 'with-progress' : ''}`}>

      {/* Header integrado */}
      <div className="survey-header">
        <div className="logo-wrap">
          <Image src="/logo.png" alt="Dental Medrano Training" width={280} height={80} style={{ objectFit: 'contain' }} priority />
        </div>
        <h1 className="survey-title">Encuesta de Satisfacción</h1>
        <p className="survey-anon">🔒 Tus respuestas son anónimas y nos ayudan a mejorar</p>
      </div>

      {/* Progreso */}
      {totalCount > 0 && (
        <div className="progress-wrap">
          <div className="progress-bar-bg">
            <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="progress-text">{answeredCount} de {totalCount} preguntas respondidas</span>
        </div>
      )}

      {/* Curso */}
      <div className="course-card">
        <label className="field-label">¿A qué curso asististe?</label>
        <select className="course-select" value={course} onChange={e => setCourse(e.target.value)}>
          <option value="">— Seleccioná tu curso —</option>
          {cursos.map(c => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
        </select>
      </div>

      {/* Preguntas */}
      {Object.entries(sections).map(([seccion, qs]) => (
        <div key={seccion}>
          <div className="section-label">{seccion}</div>
          {qs.map((q) => (
            <div className={`question-block ${answers[q.id] ? 'answered' : ''}`} key={q.id}>
              <p className="question-text">
                <span className="q-num">{q.orden}. </span>{q.texto}
              </p>
              <div className="scale-hint">
                <span>{q.etiqueta_min || 'Poco satisfecho'}</span>
                <span>{q.etiqueta_max || 'Muy satisfecho'}</span>
              </div>
              <div className="scale-row">
                {[1,2,3,4,5].map(v => (
                  <div
                    key={v}
                    className={`scale-btn ${answers[q.id] === v ? 'selected' : ''}`}
                    onClick={() => setAnswer(q.id, v)}
                  >{v}</div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}

      {/* Comentarios */}
      <div className="textarea-block">
        <p className="textarea-label">
          💬 Sugerencias y comentarios <span className="optional">(opcional)</span>
        </p>
        <textarea
          placeholder="Contanos qué podríamos mejorar o qué te gustó especialmente..."
          value={comment}
          onChange={e => setComment(e.target.value)}
        />
      </div>

      {error && <p className="error-msg">{error}</p>}
      <button className="submit-btn" onClick={handleSubmit} disabled={loading}>
        {loading ? 'Enviando...' : 'Enviar respuestas'}
      </button>
    </div>
  )
}

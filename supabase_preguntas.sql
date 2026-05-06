-- Tabla de preguntas editables
create table preguntas (
  id bigint generated always as identity primary key,
  orden integer not null,
  seccion text not null,
  texto text not null,
  activa boolean default true
);

-- RLS
alter table preguntas enable row level security;

create policy "select_anon_preguntas" on preguntas
  for select to anon using (true);

create policy "insert_anon_preguntas" on preguntas
  for insert to anon with check (true);

create policy "update_anon_preguntas" on preguntas
  for update to anon using (true);

create policy "delete_anon_preguntas" on preguntas
  for delete to anon using (true);

-- Preguntas por defecto
insert into preguntas (orden, seccion, texto) values
  (1,  'Contenido del curso',              '¿Cómo calificarías la calidad del contenido del curso?'),
  (2,  'Contenido del curso',              '¿El nivel del curso fue adecuado para tus conocimientos previos?'),
  (3,  'Contenido del curso',              '¿Los materiales de estudio (presentaciones, casos clínicos, etc.) fueron útiles?'),
  (4,  'Contenido del curso',              '¿La práctica clínica fue suficiente en relación al contenido teórico?'),
  (5,  'Docente',                          '¿Cómo evaluarías la claridad y didáctica del/la docente?'),
  (6,  'Docente',                          '¿El/la docente respondió bien las preguntas durante la clase?'),
  (7,  'Organización — Instalaciones',     '¿Cómo calificarías las instalaciones y el equipamiento?'),
  (8,  'Organización — Instalaciones',     '¿Los horarios y la puntualidad fueron respetados?'),
  (9,  'Organización — Instalaciones',     '¿Cómo evaluarías el catering y las comodidades durante el receso?'),
  (10, 'Organización — Comunicación Digital', '¿La comunicación por WhatsApp antes del curso fue clara y completa?'),
  (11, 'Experiencia General',              '¿Sentís que el curso mejoró tus habilidades o conocimientos?'),
  (12, 'Experiencia General',              '¿Recomendarías Dental Medrano Training a un colega?'),
  (13, 'Experiencia General',              '¿Cómo calificarías tu experiencia general en Dental Medrano Training?');

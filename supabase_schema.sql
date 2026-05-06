create table respuestas (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  curso text not null,
  respuestas integer[] not null,
  comentario text
);

-- Lets the "Book a Consultant" form tag its messages
alter table public.messages add column topic text check (topic is null or length(topic) <= 60);

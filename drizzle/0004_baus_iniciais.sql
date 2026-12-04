-- Os 4 baús e seus prêmios. Entram escondidos, com preço e chances zerados: a streamer define os dois no painel
-- e só então liga cada baú. Chance em décimos de ponto percentual (1000 = 100%).
INSERT INTO "chests" ("id", "name", "image_url", "cost", "active", "sort_order") VALUES
  ('comum', 'Comum', '/assets/caixas/prata.png', 0, false, 1),
  ('raro', 'Raro', '/assets/caixas/azul.png', 0, false, 2),
  ('mistico', 'Místico', '/assets/caixas/vermelha.png', 0, false, 3),
  ('diamante', 'Diamante', '/assets/caixas/diamante.png', 0, false, 4)
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
INSERT INTO "chest_prizes" ("chest_id", "kind", "amount", "chance", "sort_order") VALUES
  ('comum', 'nothing', 0, 0, 1),
  ('comum', 'boost', 1, 0, 2),
  ('raro', 'nothing', 0, 0, 1),
  ('raro', 'boost', 1, 0, 2),
  ('raro', 'boost', 2, 0, 3),
  ('mistico', 'boost', 3, 0, 1),
  ('mistico', 'boost', 5, 0, 2),
  ('mistico', 'rubini', 25, 0, 3),
  ('mistico', 'rubini', 50, 0, 4),
  ('diamante', 'boost', 5, 0, 1),
  ('diamante', 'boost', 7, 0, 2),
  ('diamante', 'boost', 10, 0, 3),
  ('diamante', 'rubini', 100, 0, 4),
  ('diamante', 'rubini', 200, 0, 5);

-- Демонстрационни данни за Club Events. Изпълни целия файл в Neon SQL Editor.
DO $demo$
DECLARE
  organizer integer;
BEGIN
  SELECT id INTO organizer FROM users
  WHERE id = 2 AND role = 'organizer' AND name = 'ОРГАНИЗАТОР ТУ СОФИЯ'
  FOR UPDATE;

  IF organizer IS NULL THEN
    RAISE EXCEPTION 'Провери базата и организаторския профил с номер 2.';
  END IF;

  INSERT INTO clubs (name) VALUES
    ('Клуб по роботика'), ('Програмен клуб'), ('Фотографски клуб'),
    ('Гейминг клуб'), ('Клуб по изкуствен интелект'), ('Клуб по дебати')
  ON CONFLICT (name) DO NOTHING;

  INSERT INTO venues (name, address) VALUES
    ('Лаборатория по роботика', 'ТУ София, Блок 1'),
    ('Компютърна зала', 'ТУ София, Блок 12'),
    ('Университетски кампус', 'ТУ София, Главен вход'),
    ('Студентски център', 'ТУ София, Студентски град'),
    ('Лекционна зала', 'ТУ София, Блок 2'),
    ('Конферентна зала', 'ТУ София, Блок 1')
  ON CONFLICT (name) DO NOTHING;

  INSERT INTO events (club_id, organizer_id, venue_id, title, description, starts_at, capacity)
  SELECT c.id, organizer, v.id, e.title, e.description,
         ((now() AT TIME ZONE 'Europe/Sofia')::date + e.days + time '17:00') AT TIME ZONE 'Europe/Sofia',
         e.capacity
  FROM (VALUES
    ('Клуб по роботика', 'Лаборатория по роботика', 'Работилница по роботика',
     'Създай своя първи робот и научи основите на програмирането с Arduino. Подходящо за начинаещи.', 3, 25),
    ('Програмен клуб', 'Компютърна зала', 'Hackathon TU Sofia',
     'Сформирай отбор, разработи приложение и представи идеята си пред жури.', 5, 50),
    ('Фотографски клуб', 'Университетски кампус', 'Фотографска разходка',
     'Разгледай кампуса и научи техники за композиция и обработка на снимки.', 7, 15),
    ('Гейминг клуб', 'Студентски център', 'Турнир по електронни спортове',
     'Включи се в университетския турнир и премери сили с други студенти.', 9, 30),
    ('Клуб по изкуствен интелект', 'Лекционна зала', 'Въведение в изкуствения интелект',
     'Запознай се с машинното обучение, генеративните модели и практическите приложения на AI.', 11, 40),
    ('Клуб по дебати', 'Конферентна зала', 'Студентски дебати',
     'Участвай в дискусия за бъдещето на технологиите и развий уменията си за аргументация.', 13, 1)
  ) AS e(club, venue, title, description, days, capacity)
  JOIN clubs c ON c.name = e.club
  JOIN venues v ON v.name = e.venue
  WHERE NOT EXISTS (
    SELECT 1 FROM events existing
    WHERE existing.title = e.title AND existing.organizer_id = organizer
  );
END
$demo$;

SELECT title, starts_at AT TIME ZONE 'Europe/Sofia' AS sofia_time, capacity
FROM events WHERE organizer_id = 2 AND starts_at > now() ORDER BY starts_at;

# Запуск и защита Lab 6

## 1. Запуск на компьютере

Открой PowerShell. PostgreSQL 18 и `psql` уже установлены в окружении этого проекта. Если запускаешь на другом компьютере, нужен PostgreSQL 16 или новее.

Чтобы русские сообщения psql отображались правильно в Windows Terminal, до запуска psql переключи кодовую страницу консоли и кодировку клиента:

```powershell
chcp 65001
$env:PGCLIENTENCODING = 'UTF8'
```

После этого запусти psql заново. Если psql уже открыт, выйди командой `\q`, выполни эти две команды в PowerShell и подключись снова. В psql можно также задать `\encoding UTF8` для текущего подключения.

Проверь клиент и перейди в папку лабораторной:

```powershell
psql --version
cd C:\Users\freef\course-catalog\course-catalog-db
```

Один раз создай роль и базы. Войди администратором PostgreSQL:

```powershell
psql -U postgres
```

В приглашении `postgres=#` введи команды (если роль/базы уже существуют, повторно их создавать не надо):

```sql
CREATE ROLE catalog_app LOGIN PASSWORD 'change-me';
CREATE DATABASE course_catalog OWNER catalog_app;
CREATE DATABASE idx_demo OWNER catalog_app;
CREATE DATABASE norm_demo OWNER catalog_app;
\q
```

Затем в PowerShell выполни SQL-файлы. Для повторного чистого запуска `schema.sql` пересоздает таблицы и удаляет их прежнее содержимое:

```powershell
$env:PGPASSWORD = 'change-me'
psql -h localhost -U catalog_app -d course_catalog -v ON_ERROR_STOP=1 -f schema.sql
psql -h localhost -U catalog_app -d course_catalog -v ON_ERROR_STOP=1 -f seed.sql
psql -h localhost -U catalog_app -d course_catalog -v ON_ERROR_STOP=1 -f queries.sql
```

Проверь число строк:

```powershell
psql -h localhost -U catalog_app -d course_catalog -c "SELECT (SELECT count(*) FROM courses) AS courses, (SELECT count(*) FROM students) AS students, (SELECT count(*) FROM enrollments) AS enrollments;"
```

Ожидается `6 | 3 | 6`. Проверить таблицы интерактивно можно так:

```powershell
psql -h localhost -U catalog_app -d course_catalog
```

В psql покажи `\dt` и `\d enrollments`, затем выйди командой `\q`.

## 2. Что показать на защите

1. **Структура таблиц.** Покажи `\dt`, `\d courses`, `\d students`, `\d enrollments`. Объясни три таблицы: курсы, студенты и связующая таблица записей. У `enrollments` два внешних ключа.
2. **Связи и ограничения.** В `schema.sql` покажи PK, `NOT NULL`, `CHECK`, `UNIQUE`, `IDENTITY` и `timestamptz`. Объясни, почему повторная запись одного студента на курс запрещена.
3. **Правила удаления.** Для курса стоит `ON DELETE RESTRICT`, потому что нельзя молча удалить курс с историей записей. Для студента `ON DELETE CASCADE`: без студента его записи не нужны.
4. **Начальные данные и запросы.** Покажи `seed.sql` и запусти `queries.sql`. Обрати внимание на фильтр/сортировку/пагинацию, `JOIN`, `LEFT JOIN`, `GROUP BY` и `HAVING`. Пустая выборка для несуществующего курса дает приложению основание вернуть 404.
5. **Ограничения и HTTP.** Назови примеры: `23514` — `CHECK`, `23505` — дубликат, `23503` — внешний ключ, `23502` — `NOT NULL`. В PostgreSQL 18 удаление занятого курса дает `23001` из-за RESTRICT. Приложение сопоставляет тип ошибки с 422/409/404; само API этой лабораторной пока не подключено к БД.
6. **Индекс.** Покажи `CREATE INDEX enrollments_student_id_idx` и планы до/после из README. До индекса был `Seq Scan` и просмотр 50 000 строк; после — `Bitmap Index Scan` и три найденные строки. Индекс ускоряет поиск записей по `student_id` и каскадное удаление студента.
7. **Транзакция.** Объясни, что после ошибки внутри транзакции нужен `ROLLBACK`, который отменит и первый INSERT. В двух окнах незакоммиченная запись не видна второму соединению, после `COMMIT` видны обе связанные записи.

## 3. Короткие ответы на вопросы преподавателя

- **Зачем ограничения в БД, если есть Pydantic?** К БД обращаются не только через API; ограничения защищают данные при импорте, миграциях и других ошибочных клиентах.
- **Почему `count(e.id)`, а не `count(*)` с `LEFT JOIN`?** Для курса без записей `LEFT JOIN` все равно дает строку, поэтому `count(*)` ошибочно вернул бы 1; `count(e.id)` даст 0.
- **Почему FK не гарантирует индекс?** PostgreSQL автоматически индексирует PK/UNIQUE, но не столбец внешнего ключа на ссылающейся стороне. Поэтому добавлен индекс `student_id`.
- **Почему `timestamptz`?** Он хранит конкретный момент времени, а не локальное время без указания зоны.
- **Что меняется в приложении?** В Lab 6 приложение еще не подключается к PostgreSQL; интеграция через SQLAlchemy и миграции будет следующим этапом курса.

## 4. Что открыть в редакторе

Для демонстрации держи рядом `schema.sql`, `seed.sql`, `queries.sql`, `experiments/idx_data.sql`, `README.md` и этот файл. На GitHub должны быть видны Mermaid ER-диаграмма, история минимум из шести осмысленных коммитов и эти SQL-файлы.

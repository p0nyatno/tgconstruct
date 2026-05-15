import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import "../styles/panelPalette.scss";
import { PANEL_ICONS } from "../components/panelIcons";

// ─── Subscription logic ───
const LS_FAV = "panel_favorites_v2";
const LS_COLLAPSE = "panel_collapse_v1";
const SUB_TIERS = ['free', 'pro', 'enterprise'];

function normalizeSubscription(sub = '') {
  return String(sub || '').split('-')[0] || 'free';
}
function tierRank(sub = '') {
  const n = normalizeSubscription(sub);
  const idx = SUB_TIERS.indexOf(n);
  return idx === -1 ? 0 : idx;
}

const PANEL_MIN_TIER = {

};

function isPanelAllowed(type, subscription) {
  const required = PANEL_MIN_TIER[type] || 'free';
  return tierRank(subscription) >= tierRank(required);
}

// ─── SVG Icon component ───
const Icon = ({ d, size = 16, stroke = 'currentColor', fill = 'none', sw = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke}
    strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

// ─── Icon paths ───
const ico = {
  search:   'M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z',
  x:        'M18 6L6 18M6 6l12 12',
  star:     'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
  lock:     'M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zM7 11V7a5 5 0 0110 0v4',
  chevDown: 'M6 9l6 6 6-6',
  chevRight:'M9 18l6-6-6-6',
  grip:     'M8 6h.01M12 6h.01M16 6h.01M8 12h.01M12 12h.01M16 12h.01M8 18h.01M12 18h.01M16 18h.01',
  zap:      'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
  // Category icons
  inbox:    'M22 12h-6l-2 3H10l-2-3H2M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z',
  terminal: 'M4 17l6-6-6-6M12 19h8',
  msgSq:    'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
  database: 'M12 2C6.48 2 2 4.02 2 6.5v11C2 19.98 6.48 22 12 22s10-2.02 10-4.5v-11C22 4.02 17.52 2 12 2zM2 6.5C2 4.02 6.48 2 12 2s10 2.02 10 4.5M2 11.5c0 2.49 4.48 4.5 10 4.5s10-2.01 10-4.5',
  type:     'M4 7V4h16v3M9 20h6M12 4v16',
  code:     'M16 18l6-6-6-6M8 6l-6 6 6 6',
  hash:     'M4 9h16M4 15h16M10 3L8 21M16 3l-2 18',
  gitBranch:'M6 3v12M18 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM18 9a9 9 0 01-9 9',
  shuffle:  'M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5',
  cpu:      'M18 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2zM9 9h6v6H9z',
  tool:     'M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z',
  compare:  'M16 3h5v5M8 3H3v5M21 3L14 10M3 3l7 7M21 21l-7-7M3 21l7-7M16 21h5v-5M8 21H3v-5',
  globe:    'M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20',
  list:     'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  clock:    'M12 2a10 10 0 100 20 10 10 0 000-20zM12 6v6l4 2',
};

// ─── Category → icon mapping ───
const CATEGORY_ICONS = {
  "Избранное": ico.star,
  "Входы": ico.inbox,
  "Команды": ico.terminal,
  "Сообщения и UI": ico.msgSq,
  "Переменные и значения": ico.database,
  "Работа со строкой": ico.type,
  "JSON и HTTP / Внешние данные": ico.globe,
  "Математика": ico.hash,
  "Сравнения": ico.compare,
  "Случайный выбор": ico.shuffle,
  "Логика и поток (Flow)": ico.gitBranch,
  "Массивы": ico.list,
  "Утилиты и отладка": ico.tool,
};


// ─── Tier colors ───
const TIER_COLORS = {
  pro: { bg: 'rgba(168,85,247,0.08)', border: 'rgba(168,85,247,0.15)', color: '#c084fc', label: 'PRO' },
  enterprise: { bg: 'rgba(251,191,36,0.08)', border: 'rgba(251,191,36,0.15)', color: '#fbbf24', label: 'ENT' },
};

// ─── Categories data ───
const DEFAULT_CATEGORIES = [
  {
    name: "Входы",
    panels: [
      { type: "tg_update", label: "Любое обновление", description: "Точка входа: срабатывает на любой update от Telegram.", defaultName: "Любое обновление" },
      { type: "tg_user_output", label: "Сообщение пользователя", description: "Срабатывает на текстовые сообщения от пользователя.", defaultName: "Сообщение пользователя" },
      { type: "tg_callback_input", label: "Колбэк", description: "Срабатывает при нажатии inline-кнопки (callback_query).", defaultName: "Колбэк" },
      { type: "tg_command", label: "Команда", description: "Триггер на ввод slash-команды.", defaultName: "Команда" },
    ]
  },
  {
    name: "Команды",
    panels: [
      { type: "tg_add_command", label: "Добавить команду", description: "Регистрирует команду для бота (setMyCommands).", defaultName: "Добавить команду" },
      { type: "tg_remove_command", label: "Удалить команду", description: "Удаляет команду из списка бота.", defaultName: "Удалить команду" },
      { type: "tg_buttons", label: "Создать кнопку", description: "Генерирует reply_markup с inline-кнопкой.", defaultName: "Создать кнопку" },
    ]
  },
  {
    name: "Сообщения и UI",
    panels: [
      { type: "tg_send_message", label: "Отправить сообщение", description: "Отправляет текст в чат с поддержкой кнопок.", defaultName: "Отправить сообщение" },
      { type: "tg_edit_message", label: "Редактировать сообщение", description: "Изменяет существующее сообщение.", defaultName: "Редактировать сообщение" },
      { type: "tg_delete_message", label: "Удалить сообщение", description: "Удаляет сообщение в чате.", defaultName: "Удалить сообщение" },
    ]
  },
  {
    name: "Переменные и значения",
    panels: [
      { type: "set_variable", label: "Установить переменную", description: "Сохраняет значение в переменные контекста.", defaultName: "Установить переменную" },
      { type: "delete_variable", label: "Удалить переменную", description: "Удаляет переменную из хранилища.", defaultName: "Удалить переменную" },
      { type: "variable_exists", label: "Переменная существует?", description: "Проверяет наличие переменной.", defaultName: "Переменная существует?" },
      { type: "text_static", label: "Текст (статический)", description: "Статическая строка или шаблон.", defaultName: "Текст (статический)" },
      { type: "number_static", label: "Число (статическое)", description: "Фиксированное числовое значение.", defaultName: "Число (статическое)" },
      { type: "constant", label: "Константа", description: "Неизменяемое значение (конфиг).", defaultName: "Константа" },
    ]
  },
  {
    name: "Массивы",
    panels: [
      { type: "array_push", label: "Добавить в массив", description: "Добавляет элемент в конец массива-переменной.", defaultName: "Добавить в массив" },
      { type: "array_pop", label: "Извлечь из массива", description: "Удаляет и возвращает последний элемент.", defaultName: "Извлечь из массива" },
      { type: "array_get", label: "Элемент по индексу", description: "Получает элемент массива по индексу.", defaultName: "Элемент по индексу" },
	  { type: "array_set", label: "Заменить по индексу", description: "Заменяет элемент массива по индексу на новое значение.", defaultName: "Заменить по индексу" },
	  { type: "array_includes", label: "Содержит элемент", description: "Проверяет, есть ли значение в массиве. Возвращает условие и индекс.", defaultName: "Содержит элемент" },
      { type: "array_length", label: "Длина массива", description: "Возвращает количество элементов.", defaultName: "Длина массива" },
      { type: "array_remove", label: "Удалить по индексу", description: "Удаляет элемент массива по индексу.", defaultName: "Удалить по индексу" },
      { type: "array_join", label: "Массив → строка", description: "Объединяет элементы массива через разделитель.", defaultName: "Массив → строка" },
	  { type: "for_each", label: "Для каждого", description: "Проходит по каждому элементу массива и выполняет действия.", defaultName: "Для каждого"},
    ]
  },
  {
    name: "Работа со строкой",
    panels: [
      { type: "string_equals", label: "Равно", description: "Сравнивает две строки на точное соответствие.", defaultName: "Равно" },
      { type: "string_contains", label: "Содержит", description: "Проверяет наличие подстроки.", defaultName: "Содержит" },
      { type: "string_regex", label: "Регулярное выражение", description: "Проверяет строку регулярным выражением.", defaultName: "Регулярное выражение" },
      { type: "concat", label: "Объединить", description: "Склеивает несколько строк в одну.", defaultName: "Объединить" },
      { type: "substring", label: "Подстрока", description: "Возвращает часть строки по индексу.", defaultName: "Подстрока" },
      { type: "string_split", label: "Разделить строку", description: "Разбивает строку на массив по разделителю.", defaultName: "Разделить строку" },
      { type: "string_replace", label: "Замена в строке", description: "Заменяет подстроку на другую.", defaultName: "Замена в строке" },
	  { type: "string_template", label: "Шаблон строки", description: "Подставляет значения из массива или объекта в шаблон по {0}, {1} или {ключ}.", defaultName: "Шаблон строки" },
    ]
  },
  {
    name: "JSON и HTTP / Внешние данные",
    panels: [
      { type: "json_parse", label: "Парсинг JSON", description: "Парсит JSON-строку в объект.", defaultName: "Парсинг JSON" },
      { type: "json_get", label: "Извлечь из JSON", description: "Читает значение по пути в объекте.", defaultName: "Извлечь из JSON" },
      { type: "json_stringify", label: "JSON → строка", description: "Преобразует объект в JSON-строку.", defaultName: "JSON → строка" },
      { type: "json_flatten", label: "Развернуть JSON", description: "Вложенная структура → плоская карта.", defaultName: "Развернуть JSON" },
      { type: "fetch_panel", label: "HTTP-запрос", description: "Делает HTTP-запрос (fetch).", defaultName: "HTTP-запрос" },
      { type: "ws_listener", label: "WebSocket", description: "Подписка на сообщения по WebSocket.", defaultName: "WebSocket" },
    ]
  },
  {
    name: "Математика",
    panels: [
      { type: "math_operation", label: "Арифметическая операция", description: "Выбранная арифметическая операция.", defaultName: "Арифметическая операция" },
      { type: "add", label: "Сложение", description: "Складывает два числа.", defaultName: "Сложение" },
      { type: "subtract", label: "Вычитание", description: "Вычитает числа.", defaultName: "Вычитание" },
      { type: "multiply", label: "Умножение", description: "Умножает два числа.", defaultName: "Умножение" },
      { type: "divide", label: "Деление", description: "Делит с защитой от /0.", defaultName: "Деление" },
      { type: "random_number", label: "Случайное число", description: "Случайное число в диапазоне.", defaultName: "Случайное число" },
    ]
  },
  {
    name: "Сравнения",
    panels: [
      { type: "number_compare", label: "Сравнение чисел", description: "Сравнивает числа и отдаёт exec.", defaultName: "Сравнение чисел" },
    ]
  },
  {
    name: "Случайный выбор",
    panels: [
      { type: "random_choice", label: "Случайный выбор", description: "Случайный элемент из списка.", defaultName: "Случайный выбор" },
      { type: "coin_flip", label: "Орел/Решка", description: "Случайное решение: Орёл или Решка.", defaultName: "Орел/Решка" },
    ]
  },
  {
    name: "Логика и поток (Flow)",
    panels: [
      { type: "and_exec", label: "И (exec)", description: "Все входящие exec-ветви истинны.", defaultName: "И (exec)" },
      { type: "or_exec", label: "ИЛИ (exec)", description: "Хотя бы одна exec-ветвь истинна.", defaultName: "ИЛИ (exec)" },
      { type: "else_exec", label: "ИНАЧЕ", description: "Альтернативный маршрут исполнения.", defaultName: "ИНАЧЕ" },
      { type: "inverse", label: "НЕ (инвертировать)", description: "Инвертирует входной exec-сигнал.", defaultName: "НЕ (инвертировать exec)" },
      { type: "delay", label: "Задержка", description: "Пауза перед продолжением выполнения.", defaultName: "Задержка" },
    ]
  },
  {
    name: "Утилиты и отладка",
    panels: [
      { type: "debug", label: "Отладка / лог", description: "Выводит данные в консоль для диагностики.", defaultName: "Отладка / лог" },
    ]
  }
];

// ─── Hooks ───
function useLocal(key, fallback) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  }, [key, state]);
  return [state, setState];
}

// ─── Highlight search text ───
function Highlight({ text = "", q = "" }) {
  if (!q) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase()
          ? <mark key={i} className="pp-mark">{part}</mark>
          : part
      )}
    </>
  );
}

function flattenCategories(categories) {
  return categories.flatMap(cat => (cat.panels || []).map(p => ({ ...p, category: cat.name })));
}

// ─── Tier badge ───
function TierBadge({ type }) {
  const tier = PANEL_MIN_TIER[type];
  if (!tier || tier === 'free') return null;
  const t = TIER_COLORS[tier];
  if (!t) return null;
  return (
    <span className="pp-tier" style={{ background: t.bg, borderColor: t.border, color: t.color }}>
      {t.label}
    </span>
  );
}

/* ════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════ */
export default function PanelPalette({ PanelRegistry, isOpen, onClose, subscription }) {
  const { user } = "";
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [favorites, setFavorites] = useLocal(LS_FAV, []);
  const [collapsed, setCollapsed] = useLocal(LS_COLLAPSE, {});
  const searchRef = useRef(null);

  const CATEGORIES = DEFAULT_CATEGORIES;
  const flat = useMemo(() => flattenCategories(CATEGORIES), [CATEGORIES]);

  // Focus search when opened
  useEffect(() => {
    if (isOpen && searchRef.current) {
      const t = setTimeout(() => searchRef.current?.focus(), 300);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  // Keyboard: Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query.trim().toLowerCase()), 150);
    return () => clearTimeout(id);
  }, [query]);

  const filteredCategories = useMemo(() => {
    if (!debouncedQuery) return CATEGORIES;
    return CATEGORIES
      .map(cat => ({
        ...cat,
        panels: (cat.panels || []).filter(p => {
          const hay = `${p.label ?? p.type} ${p.description ?? ""} ${cat.name}`.toLowerCase();
          return hay.includes(debouncedQuery);
        })
      }))
      .filter(c => c.panels.length > 0);
  }, [CATEGORIES, debouncedQuery]);

  const favoritePanels = useMemo(() => flat.filter(p => favorites.includes(p.type)), [flat, favorites]);

  const filteredFavoritePanels = useMemo(() => {
    if (!debouncedQuery) return favoritePanels;
    return favoritePanels.filter(p => {
      const hay = `${p.label ?? p.type} ${p.description ?? ""}`.toLowerCase();
      return hay.includes(debouncedQuery);
    });
  }, [favoritePanels, debouncedQuery]);

  const displayCategories = useMemo(() => {
    const cats = [];
    if (filteredFavoritePanels.length > 0) {
      cats.push({ name: "Избранное", panels: filteredFavoritePanels });
    }
    cats.push(...filteredCategories);
    return cats;
  }, [filteredFavoritePanels, filteredCategories]);

  const toggleFav = useCallback((type) => {
    setFavorites(s => s.includes(type) ? s.filter(t => t !== type) : [type, ...s].slice(0, 50));
  }, [setFavorites]);

  const handleDragStart = useCallback((e, panel) => {
    try {
      e.dataTransfer.setData("panel-type", panel.type);
      e.dataTransfer.setData("panel-display-name", panel.label || panel.defaultName || panel.type);
      e.dataTransfer.effectAllowed = "copy";
    } catch {}
  }, []);

  const toggleCollapse = useCallback((name) => {
    setCollapsed(s => ({ ...s, [name]: !s[name] }));
  }, []);

  const currentSubscription = subscription || user?.subscription || localStorage.getItem('user_subscription') || 'free';

  // Count totals
  const totalPanels = flat.length;
  const matchCount = debouncedQuery
    ? displayCategories.reduce((s, c) => s + c.panels.length, 0)
    : totalPanels;

  return (
    <div className={`pp ${isOpen ? "pp--open" : ""}`}>
      {/* ── Header ── */}
      <div className="pp-header">
        <div className="pp-header__top">
          <div className="pp-header__title">
            <Icon d={ico.cpu} size={16} stroke="var(--pp-accent)" />
            <span>Панели</span>
          </div>
          <button className="pp-close" onClick={onClose} title="Закрыть (Esc)">
            <Icon d={ico.x} size={16} />
          </button>
        </div>

        <div className="pp-search">
          <Icon d={ico.search} size={14} stroke="var(--pp-muted)" />
          <input
            ref={searchRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Поиск панелей…"
            className="pp-search__input"
          />
          {query && (
            <button className="pp-search__clear" onClick={() => setQuery('')}>
              <Icon d={ico.x} size={12} />
            </button>
          )}
        </div>

        {debouncedQuery && (
          <div className="pp-search-info">
            Найдено: <strong>{matchCount}</strong>
          </div>
        )}
      </div>

      {/* ── Categories ── */}
      <div className="pp-body">
        {displayCategories.length === 0 ? (
          <div className="pp-empty">
            <Icon d={ico.search} size={28} stroke="rgba(255,255,255,0.15)" />
            <div className="pp-empty__text">Ничего не найдено</div>
            <div className="pp-empty__hint">Попробуйте другой запрос</div>
          </div>
        ) : (
          displayCategories.map(cat => {
            const isCollapsed = collapsed[cat.name] && !debouncedQuery;
            const catIcon = CATEGORY_ICONS[cat.name] || ico.cpu;
            const isFav = cat.name === "Избранное";

            return (
              <div key={cat.name} className={`pp-cat ${isFav ? 'pp-cat--fav' : ''}`}>
                <button
                  className="pp-cat__header"
                  onClick={() => toggleCollapse(cat.name)}
                >
                  <div className="pp-cat__left">
                    <span className={`pp-cat__icon ${isFav ? 'pp-cat__icon--fav' : ''}`}>
                      <Icon d={catIcon} size={14} />
                    </span>
                    <span className="pp-cat__name">{cat.name}</span>
                    <span className="pp-cat__count">{cat.panels.length}</span>
                  </div>
                  <span className={`pp-cat__chevron ${isCollapsed ? 'pp-cat__chevron--collapsed' : ''}`}>
                    <Icon d={ico.chevDown} size={14} />
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="pp-cat__panels">
                    {cat.panels.map((p, idx) => {
                      const allowed = isPanelAllowed(p.type, currentSubscription);
                      const isFavorited = favorites.includes(p.type);
                      const panelIcon = PANEL_ICONS[p.type] || ico.cpu;
                      const tier = PANEL_MIN_TIER[p.type];

                      return (
                        <div
                          key={p.type}
                          className={`pp-item ${allowed ? '' : 'pp-item--locked'}`}
                          draggable={allowed}
                          style={{ animationDelay: `${idx * 20}ms` }}
                          onDragStart={e => {
                            if (!allowed) { e.preventDefault(); return; }
                            handleDragStart(e, p);
                          }}
                          onClick={() => {
                            if (!allowed) {
                              window.alert(`Панель «${p.label || p.type}» доступна с подписки: ${tier || 'free'}`);
                            }
                          }}
                        >
                          {/* Icon */}
                          <div className={`pp-item__icon ${allowed ? '' : 'pp-item__icon--locked'}`}>
                            {allowed
                              ? <Icon d={panelIcon} size={15} />
                              : <Icon d={ico.lock} size={13} />
                            }
                          </div>

                          {/* Body */}
                          <div className="pp-item__body">
                            <div className="pp-item__label">
                              <Highlight text={p.label || p.defaultName || p.type} q={debouncedQuery} />
                              <TierBadge type={p.type} />
                            </div>
                            <div className="pp-item__desc">
                              <Highlight text={p.description || ""} q={debouncedQuery} />
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="pp-item__actions">
                            {allowed && (
                              <button
                                className={`pp-fav ${isFavorited ? 'pp-fav--active' : ''}`}
                                onClick={e => {
                                  e.stopPropagation();
                                  toggleFav(p.type);
                                }}
                                title={isFavorited ? 'Убрать из избранного' : 'В избранное'}
                              >
                                <Icon
                                  d={ico.star}
                                  size={14}
                                  fill={isFavorited ? 'currentColor' : 'none'}
                                  sw={isFavorited ? 0 : 1.8}
                                />
                              </button>
                            )}
                            {allowed && (
                              <div className="pp-item__grip">
                                <Icon d={ico.grip} size={12} />
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ── Footer ── */}
      <div className="pp-footer">
        <span className="pp-footer__sub">
          {normalizeSubscription(currentSubscription).toUpperCase()}
        </span>
        <span className="pp-footer__count">{totalPanels} панелей</span>
      </div>
    </div>
  );
}
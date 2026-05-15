// panelIcons.js
// Shared icon SVG paths used by Panel headers and PanelPalette.
// Single source of truth — import in both places.

export const PANEL_ICONS = {
  // ── Telegram: Events ──
  tg_update:          "M13 2L3 14h9l-1 8 10-12h-9l1-8z",                                     // lightning bolt
  tg_user_output:     "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 3a4 4 0 100 8 4 4 0 000-8z", // user
  tg_callback_input:  "M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5",                                   // cursor click
  tg_command:         "M4 17l6-6-6-6M12 19h8",                                                // terminal

  // ── Telegram: Command management ──
  tg_add_command:     "M4 17l6-6-6-6M12 19h8M19 8v6M16 11h6",                                // terminal + plus
  tg_remove_command:  "M4 17l6-6-6-6M12 19h8M16 11h6",                                       // terminal + minus

  // ── Telegram: Buttons ──
  tg_buttons:         "M3 5a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2H5a2 2 0 01-2-2V5zM3 15a2 2 0 012-2h6a2 2 0 012 2v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4z", // layout grid

  // ── Telegram: Messages ──
  tg_send_message:    "M22 2L11 13M22 2l-7 20-4-9-9-4z",                                     // paper plane (send)
  tg_edit_message:    "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z", // pencil square (edit)
  tg_delete_message:  "M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2", // trash
  tg_set_keyboard:    "M2 3h20v14H2zM6 21h12M10 17v4M14 17v4M6 8h.01M10 8h.01M14 8h.01M18 8h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01", // keyboard
  tg_remove_keyboard: "M2 3h20v14H2zM6 8h.01M18 8h.01M3 3l18 14",                           // keyboard + strikethrough

  // ── Constants ──
  text_static:        "M4 7V4h16v3M9 20h6M12 4v16",                                          // T (type)
  number_static:      "M4 9h16M4 15h16M10 3L8 21M16 3l-2 18",                                // hash #
  constant:           "M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5",             // layers (constant)

  // ── Math ──
  math_operation:     "M4 9h16M4 15h16M10 3L8 21M16 3l-2 18",                                // hash
  add:                "M12 5v14M5 12h14",                                                      // plus
  subtract:           "M5 12h14",                                                              // minus
  multiply:           "M18 6L6 18M6 6l12 12",                                                 // X
  divide:             "M5 12h14M12 6h.01M12 18h.01",                                          // ÷
  random_number:      "M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1zM8 8h.01M12 12h.01M16 16h.01", // 🎲
  number_compare:     "M8 9l4-4 4 4M16 15l-4 4-4-4",                                         // chevrons up-down (compare)
  random_choice:      "M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5",                   // shuffle
  coin_flip:          "M12 2a10 10 0 100 20 10 10 0 000-20zM12 2v20M2 12h20",                // coin (circle bisected)

  // ── Strings ──
  concat:             "M15 7h3a5 5 0 010 10h-3M9 17H6A5 5 0 016 7h3",                        // link
  substring:          "M6 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12", // scissors
  string_equals:      "M5 9h14M5 15h14",                                                      // equals =
  string_contains:    "M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z",                  // search
  string_regex:       "M12 4v16M5 8l14 8M19 8L5 16",
  string_split:       "M16 3h5v5M8 3H3v5M21 3l-8.5 8.5M3 3l8.5 8.5M21 21l-8.5-8.5M3 21l8.5-8.5M16 21h5v-5M8 21H3v-5", // maximize (split apart)
  string_replace:     "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z", // pencil (replace)
  string_template:    "M16 18l6-6-6-6M8 6l-6 6 6 6M14 4l-4 16",                              // code (template)

  // ── JSON ──
  json_parse:         "M9 4H7a2 2 0 00-2 2v3c0 1.1-.9 2-2 2 1.1 0 2 .9 2 2v3a2 2 0 002 2h2M15 4h2a2 2 0 012 2v3c0 1.1.9 2 2 2-1.1 0-2 .9-2 2v3a2 2 0 01-2 2h-2M10 12h4",           // { — }
  json_get:           "M9 4H7a2 2 0 00-2 2v3c0 1.1-.9 2-2 2 1.1 0 2 .9 2 2v3a2 2 0 002 2h2M15 4h2a2 2 0 012 2v3c0 1.1.9 2 2 2-1.1 0-2 .9-2 2v3a2 2 0 01-2 2h-2M10 12h3M11 9l3 3-3 3", // { → }
  json_stringify:     "M9 4H7a2 2 0 00-2 2v3c0 1.1-.9 2-2 2 1.1 0 2 .9 2 2v3a2 2 0 002 2h2M15 4h2a2 2 0 012 2v3c0 1.1.9 2 2 2-1.1 0-2 .9-2 2v3a2 2 0 01-2 2h-2M10 8v8M14 8v8",     // { || }
  json_flatten:       "M9 4H7a2 2 0 00-2 2v3c0 1.1-.9 2-2 2 1.1 0 2 .9 2 2v3a2 2 0 002 2h2M15 4h2a2 2 0 012 2v3c0 1.1.9 2 2 2-1.1 0-2 .9-2 2v3a2 2 0 01-2 2h-2M9 9h6M9 12h6M9 15h6", // { ≡ }

  // ── Variables ──
  set_variable:       "M12 2C6.48 2 2 4.02 2 6.5v11C2 19.98 6.48 22 12 22s10-2.02 10-4.5v-11C22 4.02 17.52 2 12 2zM2 6.5C2 4.02 6.48 2 12 2s10 2.02 10 4.5M2 11.5c0 2.49 4.48 4.5 10 4.5s10-2.01 10-4.5", // database
  delete_variable:    "M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M10 11v6M14 11v6", // trash with lines
  variable_exists:    "M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16zM9 11h4M11 9v4", // search + plus (exists?)

  // ── Logic / Flow ──
  and_exec:           "M6 4v16M18 4v16M6 12h12",                                              // H shape (AND gate)
  or_exec:            "M9 4c6 4 6 16 0 20M15 4c-6 4-6 16 0 20",                              // OR gate curves
  else_exec:          "M12 3v6l-4 4h8l-4 4v4",                                                // flow split down
  inverse:            "M12 2a10 10 0 100 20 10 10 0 000-20zM4.93 4.93l14.14 14.14",          // circle + slash (NOT)
  logic_if:           "M6 3v12M18 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM18 9a9 9 0 01-9 9", // git branch

  // ── Arrays ──
  array_push:         "M7 4H5v16h2M17 4h2v16h-2M12 9v6M9 12h6",                              // [ + ]
  array_pop:          "M7 4H5v16h2M17 4h2v16h-2M12 16V8M9 11l3-3 3 3",                       // [ ↑ ]
  array_get:          "M7 4H5v16h2M17 4h2v16h-2M10 12h5M13 9l3 3-3 3",                       // [ → ]
  array_set:          "M7 4H5v16h2M17 4h2v16h-2M15 8l-6 6-.5 2.5L11 16l6-6z",               // [ ✎ ]
  array_length:       "M7 4H5v16h2M17 4h2v16h-2M10 9v6M14 9v6M9 11h6M9 13h6",               // [ # ]
  array_remove:       "M7 4H5v16h2M17 4h2v16h-2M10 10l4 4M14 10l-4 4",                       // [ × ]
  array_join:         "M7 4H5v16h2M17 4h2v16h-2M9 12h6",                                     // [ — ]
  array_includes:     "M7 4H5v16h2M17 4h2v16h-2M9 12l2 2 4-4",                               // [ ✓ ]
  for_each:           "M17 1l4 4-4 4M3 11V9a4 4 0 014-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 01-4 4H3", // loop arrows

  // ── Network ──
  fetch_panel:        "M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z", // globe
  ws_listener:        "M22 12h-4l-3 9L9 3l-3 9H2",                                           // activity (live data)

  // ── Flow control ──
  delay:              "M12 2a10 10 0 100 20 10 10 0 000-20zM12 6v6l4 2",                     // clock

  // ── Debug ──
  debug:              "M12 12h.01M3 3l18 18M10.5 5.5A8 8 0 0120 12M5.5 10.5A8 8 0 0112 20M6.5 6.5L12 12M18.5 18.5L12 12M4 12h.01M20 12h.01M12 4h.01M12 20h.01", // bug target
};

/** Render an inline SVG icon from path data */
export function PanelIcon({ type, size = 16, className = "" }) {
  const d = PANEL_ICONS[type];
  if (!d) return null;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}
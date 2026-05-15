// src/pages/constructor/components/ConstructorPage.jsx
import React, { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ConstructorApp from "./constructorApp"; // убедись, что путь верный и default export есть

export default function ConstructorPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const botId = params.get("bot");

  useEffect(() => {
    if (!botId) {
      try {
        const cur = localStorage.getItem("currentBot");
        if (cur) {
          const parsed = JSON.parse(cur);
          if (parsed?.id) {
            navigate(`/constructor?bot=${encodeURIComponent(parsed.id)}`, { replace: true });
            return;
          }
        }
      } catch (e) {
        // ignore
      }
      navigate("/bots", { replace: true });
      return;
    }

    try {
      localStorage.setItem("currentBot", JSON.stringify({ id: botId }));
    } catch (e) {
      console.warn("Failed to write currentBot to localStorage", e);
    }

    // если нужно — тут можно dispatch(loadBot(botId))
  }, [botId, navigate]);

  if (!botId) return null;

  return <ConstructorApp />;
}

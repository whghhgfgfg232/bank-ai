import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CATEGORY_META,
  ERRORS,
  SECRET_ERROR,
  type ErrorCategory,
  type ErrorEntry,
} from "./data/errors";

type ViewMode = "card" | "list" | "secret";

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function App() {
  // Создаём перемешанную колоду один раз
  const deck = useMemo(() => shuffleArray(ERRORS), []);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<ViewMode>("card");
  const [direction, setDirection] = useState<1 | -1>(1);
  const [showHint, setShowHint] = useState(false);

  const total = deck.length;
  const current: ErrorEntry = deck[index];
  const isFinished = index >= total;
  const meta = CATEGORY_META[current.category as Exclude<ErrorCategory, "secret">];

  const next = () => {
    setDirection(1);
    setShowHint(false);
    if (index + 1 >= total) {
      setMode("secret");
      setIndex(index + 1);
    } else {
      setIndex(index + 1);
    }
  };

  const prev = () => {
    setDirection(-1);
    setShowHint(false);
    if (mode === "secret") {
      setMode("card");
      setIndex(total - 1);
      return;
    }
    setIndex((i) => Math.max(0, i - 1));
  };

  const restart = () => {
    setDirection(-1);
    setShowHint(false);
    setMode("card");
    setIndex(0);
  };

  const openList = () => {
    setMode("list");
    setShowHint(false);
  };

  const goTo = (i: number) => {
    setDirection(i > index ? 1 : -1);
    setIndex(i);
    setMode("card");
    setShowHint(false);
  };

  // Прогресс
  const progress = Math.min(index / total, 1);

  // Цвет фона меняется в зависимости от категории
  useEffect(() => {
    const bg = isFinished || mode === "secret" ? "secret" : current.category;
    const map: Record<string, string> = {
      redirect: "from-sky-100 via-cyan-50 to-white",
      warning: "from-amber-100 via-orange-50 to-white",
      info: "from-emerald-100 via-teal-50 to-white",
      client: "from-rose-100 via-pink-50 to-white",
      server: "from-violet-100 via-indigo-50 to-white",
      secret: "from-fuchsia-200 via-amber-100 to-cyan-100",
    };
    document.body.style.background = "";
    document.body.className = `bg-gradient-to-br ${map[bg]} transition-colors duration-700`;
  }, [current, isFinished, mode]);

  const variants = {
    enter: (dir: number) => ({ x: dir > 0 ? 80 : -80, opacity: 0, scale: 0.96 }),
    center: { x: 0, opacity: 1, scale: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -80 : 80, opacity: 0, scale: 0.96 }),
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden font-sans text-slate-800">
      {/* Декоративные плавающие круги */}
      <FloatingShapes />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-6 sm:px-6 sm:py-10">
        {/* HEADER */}
        <header className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br ${
                isFinished || mode === "secret"
                  ? "from-fuchsia-500 to-amber-400"
                  : meta.gradient
              } shadow-lg ${meta.glow}`}
            >
              <span className="text-xl">
                {isFinished || mode === "secret" ? "🌈" : meta.emoji}
              </span>
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                Симулятор ошибок
              </h1>
              <p className="text-xs text-slate-500 sm:text-sm">
                Пять категорий · 25 ошибок · один секретный бонус
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={openList}
              className="rounded-xl bg-white/70 px-3 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 backdrop-blur transition hover:bg-white hover:shadow"
            >
              📋 Список
            </button>
            <button
              onClick={restart}
              className="rounded-xl bg-white/70 px-3 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 backdrop-blur transition hover:bg-white hover:shadow"
            >
              ↺ Заново
            </button>
          </div>
        </header>

        {/* PROGRESS */}
        <ProgressBar progress={progress} finished={isFinished || mode === "secret"} />

        {/* MAIN */}
        <main className="relative flex flex-1 items-center justify-center py-6">
          <AnimatePresence mode="wait" custom={direction}>
            {mode === "list" ? (
              <motion.div
                key="list"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="w-full"
              >
                <ErrorList
                  errors={ERRORS}
                  currentIndex={Math.min(index, total - 1)}
                  onPick={goTo}
                  onClose={() => setMode("card")}
                />
              </motion.div>
            ) : mode === "secret" || isFinished ? (
              <motion.div
                key="secret"
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: "spring", stiffness: 260, damping: 26 }}
                className="w-full"
              >
                <SecretCard error={SECRET_ERROR} onRestart={restart} />
              </motion.div>
            ) : (
              <motion.div
                key={current.code}
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: "spring", stiffness: 260, damping: 26 }}
                className="w-full"
              >
                <ErrorCard
                  error={current}
                  index={index}
                  total={total}
                  showHint={showHint}
                  onToggleHint={() => setShowHint((v) => !v)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* CONTROLS */}
        {mode === "card" && !isFinished && (
          <div className="mt-2 flex items-center justify-between gap-3">
            <button
              onClick={prev}
              disabled={index === 0}
              className="group flex items-center gap-2 rounded-2xl bg-white/80 px-5 py-3 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 backdrop-blur transition hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
            >
              <span className="transition group-hover:-translate-x-0.5">←</span> Назад
            </button>

            <div className="text-center text-xs text-slate-500 sm:text-sm">
              {index + 1} / {total}
            </div>

            <motion.button
              onClick={next}
              whileTap={{ scale: 0.96 }}
              whileHover={{ scale: 1.03 }}
              className={`flex items-center gap-2 rounded-2xl bg-gradient-to-br ${
                meta.gradient
              } px-6 py-3 text-sm font-semibold text-white shadow-lg ${
                meta.glow
              } ring-1 ring-white/40 transition`}
            >
              Следующая ошибка <span>→</span>
            </motion.button>
          </div>
        )}

        {/* FOOTER */}
        <footer className="mt-8 text-center text-xs text-slate-400">
          Учебный симулятор · Никакие реальные сервисы не пострадали 💙
        </footer>
      </div>
    </div>
  );
}

/* --------------------------- Компоненты --------------------------- */

function ProgressBar({ progress, finished }: { progress: number; finished: boolean }) {
  return (
    <div className="mb-6">
      <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
        <span>{finished ? "🎉 Симулятор пройден!" : "Прогресс симулятора"}</span>
        <span>{Math.round(progress * 100)}%</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/60 ring-1 ring-slate-200">
        <motion.div
          className={`h-full rounded-full ${
            finished
              ? "bg-gradient-to-r from-fuchsia-500 via-amber-400 to-cyan-400"
              : "bg-gradient-to-r from-violet-500 via-sky-500 to-emerald-500"
          }`}
          initial={false}
          animate={{ width: `${Math.min(progress * 100, 100)}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>
    </div>
  );
}

function ErrorCard({
  error,
  index,
  total,
  showHint,
  onToggleHint,
}: {
  error: ErrorEntry;
  index: number;
  total: number;
  showHint: boolean;
  onToggleHint: () => void;
}) {
  const meta = CATEGORY_META[error.category as Exclude<ErrorCategory, "secret">];

  return (
    <div
      className={`relative mx-auto w-full max-w-2xl overflow-hidden rounded-3xl bg-white/80 p-6 shadow-2xl ring-1 ring-white/60 backdrop-blur-xl sm:p-10 ${meta.glow}`}
    >
      {/* Декоративный фон */}
      <div
        className={`pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gradient-to-br ${meta.gradient} opacity-20 blur-3xl`}
      />
      <div
        className={`pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-gradient-to-tr ${meta.gradient} opacity-15 blur-3xl`}
      />

      <div className="relative">
        <div className="mb-6 flex items-center justify-between">
          <span
            className={`inline-flex items-center gap-2 rounded-full ${meta.bg} px-3 py-1 text-xs font-semibold ${meta.text} ring-1 ${meta.ring}`}
          >
            <span>{meta.emoji}</span>
            {meta.label}
          </span>
          <span className="text-xs font-medium text-slate-400">
            {index + 1} из {total}
          </span>
        </div>

        {/* Большая иконка */}
        <motion.div
          initial={{ scale: 0.6, rotate: -8, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.05 }}
          className={`mx-auto mb-5 grid h-24 w-24 place-items-center rounded-3xl bg-gradient-to-br ${meta.gradient} text-5xl shadow-xl ${meta.glow}`}
        >
          <span className="drop-shadow-sm">{error.icon}</span>
        </motion.div>

        {/* Код */}
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-center"
        >
          <div
            className={`inline-block bg-gradient-to-br ${meta.gradient} bg-clip-text text-6xl font-extrabold tracking-tighter text-transparent sm:text-7xl`}
          >
            {error.code}
          </div>
        </motion.div>

        {/* Заголовок */}
        <motion.h2
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="mt-4 text-center text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
        >
          {error.title}
        </motion.h2>

        {/* Сообщение */}
        <motion.p
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mx-auto mt-3 max-w-md text-center text-sm leading-relaxed text-slate-600 sm:text-base"
        >
          {error.message}
        </motion.p>

        {/* Подсказка */}
        <div className="mt-6 flex justify-center">
          <button
            onClick={onToggleHint}
            className={`group inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
              showHint
                ? `${meta.bg} ${meta.text} ring-1 ${meta.ring}`
                : "bg-slate-100/80 text-slate-500 hover:bg-slate-200/80"
            }`}
          >
            <span className={`transition ${showHint ? "rotate-90" : ""}`}>💡</span>
            {showHint ? "Скрыть подсказку" : "Показать подсказку"}
          </button>
        </div>

        <AnimatePresence>
          {showHint && error.hint && (
            <motion.div
              initial={{ height: 0, opacity: 0, y: -8 }}
              animate={{ height: "auto", opacity: 1, y: 0 }}
              exit={{ height: 0, opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div
                className={`mt-4 rounded-2xl ${meta.bg} p-4 text-sm ${meta.text} ring-1 ${meta.ring}`}
              >
                <span className="font-semibold">Подсказка: </span>
                {error.hint}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function ErrorList({
  errors,
  currentIndex,
  onPick,
  onClose,
}: {
  errors: ErrorEntry[];
  currentIndex: number;
  onPick: (i: number) => void;
  onClose: () => void;
}) {
  const groupedWithIndex: Record<string, { error: ErrorEntry; originalIndex: number }[]> = {};
  errors.forEach((e, i) => {
    if (!groupedWithIndex[e.category]) groupedWithIndex[e.category] = [];
    groupedWithIndex[e.category].push({ error: e, originalIndex: i });
  });

  return (
    <div className="mx-auto w-full max-w-2xl rounded-3xl bg-white/85 p-6 shadow-2xl ring-1 ring-white/60 backdrop-blur-xl sm:p-8">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Все ошибки</h2>
        <button
          onClick={onClose}
          className="rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-200"
        >
          Закрыть ✕
        </button>
      </div>

      <div className="max-h-[60vh] space-y-5 overflow-y-auto pr-2">
        {(Object.keys(CATEGORY_META) as Array<keyof typeof CATEGORY_META>).map((cat) => {
          const items = groupedWithIndex[cat] || [];
          const meta = CATEGORY_META[cat];
          return (
            <div key={cat}>
              <div className="mb-2 flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full bg-gradient-to-br ${meta.gradient}`} />
                <h3 className={`text-sm font-semibold ${meta.text}`}>
                  {meta.label} · {meta.range}
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {items.map(({ error, originalIndex }) => {
                  const active = originalIndex === currentIndex;
                  return (
                    <button
                      key={error.code}
                      onClick={() => onPick(originalIndex)}
                      className={`group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition ${
                        active
                          ? `${meta.bg} ${meta.text} ring-2 ${meta.ring}`
                          : "bg-white/70 text-slate-700 ring-1 ring-slate-200 hover:bg-white hover:shadow"
                      }`}
                    >
                      <span
                        className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br ${meta.gradient} text-base text-white shadow-sm`}
                      >
                        {error.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold tabular-nums">{error.code}</div>
                        <div className="truncate text-xs opacity-80">{error.title}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SecretCard({ error, onRestart }: { error: ErrorEntry; onRestart: () => void }) {
  return (
    <div className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-3xl bg-white/85 p-8 shadow-2xl ring-1 ring-white/60 backdrop-blur-xl sm:p-12">
      {/* Радужный фон */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-fuchsia-300/30 via-amber-200/30 to-cyan-300/30" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 animate-pulse rounded-full bg-fuchsia-400/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 animate-pulse rounded-full bg-amber-400/30 blur-3xl" />

      <div className="relative text-center">
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 150, damping: 14 }}
          className="mx-auto mb-6 grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-fuchsia-500 via-amber-400 to-cyan-400 text-6xl shadow-2xl"
        >
          {error.icon}
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-r from-fuchsia-600 via-amber-500 to-cyan-600 bg-clip-text text-7xl font-extrabold tracking-tighter text-transparent sm:text-8xl"
        >
          {error.code}
        </motion.div>

        <motion.h2
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-4 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
        >
          {error.title}
        </motion.h2>

        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base"
        >
          {error.message}
        </motion.p>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <button
            onClick={onRestart}
            className="rounded-2xl bg-gradient-to-r from-fuchsia-500 via-amber-400 to-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:scale-[1.03] hover:shadow-xl"
          >
            🔄 Пройти симулятор ещё раз
          </button>
        </motion.div>
      </div>
    </div>
  );
}

function FloatingShapes() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-gradient-to-br from-violet-300/40 to-fuchsia-300/40 blur-3xl"
        animate={{ y: [0, -30, 0], x: [0, 20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-gradient-to-br from-sky-300/40 to-cyan-300/40 blur-3xl"
        animate={{ y: [0, 40, 0], x: [0, -20, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-gradient-to-br from-emerald-300/40 to-teal-300/40 blur-3xl"
        animate={{ y: [0, -20, 0], x: [0, 30, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

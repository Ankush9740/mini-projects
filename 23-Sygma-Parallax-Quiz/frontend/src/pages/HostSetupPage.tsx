import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, FileText, RefreshCw } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { PageErrorCard, PageLoadingCard } from '../components/ui/PageStateCard';
import { parallaxApi } from '../lib/api/client';
import { saveHostSession } from '../lib/storage';
import type { QuizSummary } from '../types/protocol';

export function HostSetupPage() {
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [invalidFiles, setInvalidFiles] = useState<Array<{ file: string; reason: string }>>([]);
  const [selectedQuizId, setSelectedQuizId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const loadQuizzes = () => {
    setLoading(true);
    setLoadError(null);

    parallaxApi
      .getQuizzes()
      .then((data) => {
        setQuizzes(data.quizzes);
        setInvalidFiles(data.invalidFiles);
        setSelectedQuizId((prev) =>
          prev && data.quizzes.some((q) => q.id === prev)
            ? prev
            : (data.quizzes[0]?.id ?? ''),
        );
        setLoading(false);
      })
      .catch((err: unknown) => {
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load quizzes from the server.',
        );
        setLoading(false);
      });
  };

  useEffect(() => {
    document.title = 'Host Setup — PARALLAX';
    loadQuizzes();
  }, []);

  const showLocalhostQrHint =
    typeof window !== 'undefined' &&
    window.location.hostname === 'localhost' &&
    !import.meta.env.VITE_PUBLIC_APP_URL?.trim();

  const selectedQuiz = useMemo(
    () => quizzes.find((q) => q.id === selectedQuizId) ?? quizzes[0] ?? null,
    [quizzes, selectedQuizId],
  );

  async function handleCreateRoom() {
    if (!selectedQuiz) {
      setCreateError('No valid quiz is available to host.');
      return;
    }

    setCreateError(null);
    setCreating(true);

    try {
      const created = await parallaxApi.createRoom(selectedQuiz.id);
      saveHostSession({
        roomCode: created.roomCode,
        sessionId: created.sessionId,
        hostToken: created.hostToken,
        quizId: selectedQuiz.id,
      });
      navigate(`/host/${created.roomCode}`, { replace: true });
    } catch (err: unknown) {
      setCreateError(
        err instanceof Error ? err.message : 'Could not create room. Please try again.',
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="parallax-stage-pattern relative flex min-h-dvh flex-col bg-deep text-ink-on-dark">
      <a
        href="#host-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-on-dark"
      >
        Skip to main content
      </a>

      {/* Quiet radial top vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[360px]"
        style={{
          background:
            'radial-gradient(60% 100% at 50% 0%, rgba(84, 37, 184, 0.22) 0%, rgba(22, 13, 45, 0) 75%)',
        }}
      />

      {/* 1. Compact Header */}
      <header className="relative z-10 w-full border-b border-deep-border/70">
        <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <BrandMark compact />

          <Button
            variant="dark-ghost"
            size="sm"
            icon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={loadQuizzes}
            disabled={loading || creating}
          >
            Refresh
          </Button>
        </div>
      </header>

      <main
        id="host-main"
        className="relative z-10 mx-auto flex w-full max-w-[680px] flex-1 flex-col justify-center px-5 py-10 sm:px-8 sm:py-12"
      >
        {loading && <PageLoadingCard tone="dark" message="Loading quiz…" />}

        {loadError && !loading && (
          <PageErrorCard
            tone="dark"
            title="Unable to load quiz"
            message={loadError}
            action={
              <Button variant="dark-secondary" onClick={loadQuizzes}>
                Try again
              </Button>
            }
          />
        )}

        {!loading && !loadError && !selectedQuiz && (
          <div className="rounded-xl border border-dashed border-deep-border bg-deep-elevated/40 px-6 py-16 text-center">
            <FileText className="mx-auto h-7 w-7 text-lavender" aria-hidden="true" />
            <h1 className="mt-3 text-lg font-bold text-ink-on-dark">No valid quiz found</h1>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#CFC4EB]">
              Place a valid Quizloom portable JSON v1 file in{' '}
              <span className="font-mono text-xs font-semibold text-ink-on-dark">
                backend/quizzes/
              </span>{' '}
              and refresh.
            </p>
          </div>
        )}

        {!loading && !loadError && selectedQuiz && (
          <div className="space-y-6">
            {/* Single-quiz launch panel */}
            <section className="overflow-hidden rounded-xl border border-deep-border bg-[#1B1136]">
              <div className="px-6 pt-7 pb-6 sm:px-8 sm:pt-8 sm:pb-7">
                <p className="text-[11px] font-bold tracking-[0.18em] text-[#CDB7FF] uppercase">
                  Host Quiz
                </p>

                <h1 className="mt-2.5 text-2xl font-bold leading-tight tracking-[-0.02em] text-ink-on-dark sm:text-[32px]">
                  {selectedQuiz.title}
                </h1>

                {selectedQuiz.description && (
                  <p className="mt-2.5 text-sm leading-relaxed text-[#CFC4EB] sm:text-[15px]">
                    {selectedQuiz.description}
                  </p>
                )}

                {/* Minimal native selector only if multiple quiz files exist on disk */}
                {quizzes.length > 1 && (
                  <div className="mt-5">
                    <label
                      htmlFor="quiz-select"
                      className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] text-ink-on-dark-muted uppercase"
                    >
                      Quiz file
                    </label>
                    <select
                      id="quiz-select"
                      value={selectedQuiz.id}
                      disabled={creating}
                      onChange={(e) => {
                        setSelectedQuizId(e.target.value);
                        if (createError) setCreateError(null);
                      }}
                      className="min-h-11 w-full rounded-lg border border-deep-border bg-deep px-3.5 text-sm font-medium text-ink-on-dark focus-visible:outline-2 focus-visible:outline-lavender"
                    >
                      {quizzes.map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Actual backend metadata */}
                <dl className="mt-6 grid grid-cols-3 divide-x divide-deep-border/80 border-t border-deep-border/80 pt-5">
                  <div className="pr-4">
                    <dt className="text-[10px] font-semibold tracking-[0.14em] text-ink-on-dark-muted/80 uppercase">
                      Questions
                    </dt>
                    <dd className="mt-1 tabular-nums font-mono text-2xl font-bold text-ink-on-dark">
                      {selectedQuiz.questionCount}
                    </dd>
                  </div>
                  <div className="px-4">
                    <dt className="text-[10px] font-semibold tracking-[0.14em] text-ink-on-dark-muted/80 uppercase">
                      Points each
                    </dt>
                    <dd className="mt-1 tabular-nums font-mono text-2xl font-bold text-lavender">
                      {selectedQuiz.pointsPerCorrectAnswer}
                    </dd>
                  </div>
                  <div className="pl-4">
                    <dt className="text-[10px] font-semibold tracking-[0.14em] text-ink-on-dark-muted/80 uppercase">
                      Total time
                    </dt>
                    <dd className="mt-1 tabular-nums font-mono text-2xl font-bold text-ink-on-dark">
                      {selectedQuiz.totalTimeSeconds}s
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Single clear primary action */}
              <div className="border-t border-deep-border bg-deep/75 px-6 py-5 sm:px-8">
                {createError && (
                  <p role="alert" className="mb-3 text-xs font-medium text-[#FCA5A5]">
                    {createError}
                  </p>
                )}

                <Button
                  size="lg"
                  fullWidth
                  loading={creating}
                  disabled={creating}
                  icon={<ArrowRight className="h-4 w-4" />}
                  onClick={() => void handleCreateRoom()}
                  className="min-h-[52px] text-sm font-bold tracking-[0.06em] uppercase"
                >
                  {creating ? 'Creating room…' : 'CREATE ROOM'}
                </Button>
              </div>
            </section>

            {/* Operational notices (shown only when applicable) */}
            {showLocalhostQrHint && (
              <p className="flex items-start gap-2 text-xs text-[#FDE68A]/85">
                <AlertCircle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FBBF24]"
                  aria-hidden="true"
                />
                <span>
                  Running on <span className="font-semibold text-ink-on-dark">localhost</span>{' '}
                  without{' '}
                  <span className="font-mono font-semibold text-ink-on-dark">
                    VITE_PUBLIC_APP_URL
                  </span>
                  . Phones scanning the lobby QR code need a LAN IP or public domain.
                </span>
              </p>
            )}

            {invalidFiles.length > 0 && (
              <div className="rounded-lg border border-[#FBBF24]/25 bg-[#3A2408]/45 px-4 py-3 text-xs text-[#FDE68A]/90">
                <p className="font-semibold">
                  Skipped <span className="tabular-nums font-mono">{invalidFiles.length}</span>{' '}
                  invalid quiz file{invalidFiles.length === 1 ? '' : 's'}
                </p>
                <ul className="mt-1.5 space-y-0.5 text-[#FDE68A]/80">
                  {invalidFiles.map((item) => (
                    <li key={item.file}>
                      <span className="font-mono font-semibold text-ink-on-dark">{item.file}</span>:{' '}
                      {item.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

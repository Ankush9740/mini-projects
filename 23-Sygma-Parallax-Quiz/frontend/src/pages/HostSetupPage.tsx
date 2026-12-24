import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Clock, FileText, RefreshCw } from 'lucide-react';
import { HostShell } from '../components/host/HostShell';
import { Button } from '../components/ui/Button';
import { PageErrorCard, PageLoadingCard } from '../components/ui/PageStateCard';
import { StatusBadge } from '../components/ui/StatusBadge';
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
    () => quizzes.find((q) => q.id === selectedQuizId) ?? null,
    [quizzes, selectedQuizId],
  );

  async function handleCreateRoom() {
    if (!selectedQuiz) {
      setCreateError('Select a valid quiz before creating a session.');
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
    <HostShell>
      <div className="space-y-6 pb-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Session Setup
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Choose a quiz to host
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Select a validated Quizloom v1 definition from the server to open a live room.
            </p>
          </div>
          <Button
            variant="secondary"
            icon={<RefreshCw className="h-4 w-4" />}
            onClick={loadQuizzes}
            disabled={loading || creating}
          >
            Refresh quizzes
          </Button>
        </div>

        {loading && <PageLoadingCard message="Loading available quizzes…" />}

        {loadError && !loading && (
          <PageErrorCard
            title="Unable to load quizzes"
            message={loadError}
            action={
              <Button variant="secondary" onClick={loadQuizzes}>
                Try again
              </Button>
            }
          />
        )}

        {!loading && !loadError && quizzes.length === 0 && (
          <div className="rounded-xl border border-dashed border-border-strong bg-card px-6 py-14 text-center">
            <FileText className="mx-auto h-8 w-8 text-ink-secondary" aria-hidden="true" />
            <h2 className="mt-3 text-base font-bold text-ink">No valid quizzes found</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-ink-secondary">
              Add a valid Quizloom portable JSON v1 file to{' '}
              <span className="font-semibold text-ink">backend/quizzes/</span> and refresh.
            </p>
          </div>
        )}

        {showLocalhostQrHint && (
          <div className="flex items-start gap-2.5 rounded-lg border border-warning-border bg-warning-soft px-4 py-3 text-xs font-medium text-warning">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Running on <span className="font-semibold">localhost</span> without{' '}
              <span className="font-semibold">VITE_PUBLIC_APP_URL</span>. Phones scanning the lobby QR code need a LAN IP or public domain to reach this server.
            </span>
          </div>
        )}

        {!loading && !loadError && quizzes.length > 0 && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
            {/* Available quiz list */}
            <section aria-label="Available quizzes" className="space-y-3">
              {quizzes.map((quiz) => {
                const isSelected = quiz.id === selectedQuizId;
                return (
                  <button
                    key={quiz.id}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={creating}
                    onClick={() => {
                      setSelectedQuizId(quiz.id);
                      if (createError) setCreateError(null);
                    }}
                    className={`transition-select w-full cursor-pointer rounded-xl border p-5 text-left disabled:cursor-not-allowed disabled:opacity-60 ${
                      isSelected
                        ? 'border-violet bg-lavender-soft ring-2 ring-violet/30'
                        : 'border-border-subtle bg-card hover:border-primary/50 hover:bg-lavender-tint'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h2 className="text-lg font-bold tracking-tight text-ink">
                          {quiz.title}
                        </h2>
                        <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                          {quiz.description || 'No description provided.'}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? 'border-primary bg-primary text-ink-on-dark'
                            : 'border-border-strong bg-card'
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <StatusBadge tone={isSelected ? 'primary' : 'neutral'}>
                        <span className="tabular-nums font-mono font-bold">
                          {quiz.questionCount}
                        </span>{' '}
                        questions
                      </StatusBadge>
                      <StatusBadge tone="neutral">
                        <span className="tabular-nums font-mono font-bold">
                          {quiz.pointsPerCorrectAnswer}
                        </span>{' '}
                        pts / correct
                      </StatusBadge>
                      <StatusBadge tone="neutral" icon={<Clock className="h-3.5 w-3.5" />}>
                        <span className="tabular-nums font-mono font-bold">
                          {quiz.totalTimeSeconds}s
                        </span>{' '}
                        total
                      </StatusBadge>
                    </div>
                  </button>
                );
              })}

              {invalidFiles.length > 0 && (
                <div className="rounded-xl border border-warning-border bg-warning-soft p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-warning">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Skipped{' '}
                      <span className="tabular-nums font-mono">{invalidFiles.length}</span> invalid
                      quiz file{invalidFiles.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-warning/90">
                    {invalidFiles.map((item) => (
                      <li key={item.file}>
                        <span className="font-semibold">{item.file}</span>: {item.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Selected quiz preview & Create Room CTA */}
            <aside className="rounded-xl border border-deep-border bg-deep p-5 text-ink-on-dark lg:sticky lg:top-6 sm:p-6">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-lavender uppercase">
                Selected quiz
              </p>

              {selectedQuiz ? (
                <div className="mt-3 space-y-5">
                  <div>
                    <h2 className="text-xl font-bold text-ink-on-dark">{selectedQuiz.title}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-on-dark-muted">
                      {selectedQuiz.description || 'No description provided.'}
                    </p>
                  </div>

                  <dl className="grid grid-cols-3 gap-2.5 border-y border-deep-border py-4">
                    <div>
                      <dt className="text-[10px] font-semibold tracking-[0.12em] text-lavender uppercase">
                        Questions
                      </dt>
                      <dd className="tabular-nums mt-1 font-mono text-lg font-bold text-ink-on-dark">
                        {selectedQuiz.questionCount}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold tracking-[0.12em] text-lavender uppercase">
                        Points
                      </dt>
                      <dd className="tabular-nums mt-1 font-mono text-lg font-bold text-ink-on-dark">
                        {selectedQuiz.pointsPerCorrectAnswer}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold tracking-[0.12em] text-lavender uppercase">
                        Duration
                      </dt>
                      <dd className="tabular-nums mt-1 font-mono text-lg font-bold text-ink-on-dark">
                        {selectedQuiz.totalTimeSeconds}s
                      </dd>
                    </div>
                  </dl>

                  <p className="text-xs leading-relaxed text-ink-on-dark-muted">
                    Creating a room generates a unique 6-digit code and opens your live host lobby.
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-sm text-ink-on-dark-muted">
                  Select a quiz from the list to preview its details.
                </p>
              )}

              {createError && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-danger-border/50 bg-danger/20 px-3.5 py-2.5 text-xs font-medium text-danger-soft"
                >
                  {createError}
                </div>
              )}

              <Button
                size="lg"
                fullWidth
                loading={creating}
                disabled={!selectedQuiz || creating}
                icon={<ArrowRight className="h-4 w-4" />}
                onClick={() => void handleCreateRoom()}
                className="mt-5"
              >
                {creating ? 'Creating room…' : 'Create live room'}
              </Button>
            </aside>
          </div>
        )}
      </div>
    </HostShell>
  );
}

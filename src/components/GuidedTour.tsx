import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import type { GameRecord } from '../../model/game.model';
import type { MahjSession } from '../../model/mahj-session.model';
import type { Tab } from '../App';

interface TourState {
  session?: MahjSession;   // the session created during this tour
  isPending: boolean;      // ...which has not been saved yet
  games: GameRecord[];     // ...and its games
  activeTab: Tab;
}

interface TourStep {
  target: string;          // data-tour value of the element to point at
  title: string;
  body: string;
  isDone: (s: TourState) => boolean;
}

// Steps complete from app state, not from the click itself, so a failed save never counts.
const STEPS: TourStep[] = [
  {
    target: 'new-session',
    title: 'Click "New Session"',
    body: 'A session is one get-together, like a Tuesday mahj night. It holds all the games you play that day.',
    isDone: s => !!s.session,
  },
  {
    target: 'session-form',
    title: 'Click "Save Session"',
    body: 'Give it a title if you like, check the date, then save.',
    isDone: s => !!s.session && !s.isPending,
  },
  {
    target: 'add-player',
    title: 'Click "Add Player"',
    body: 'Your first game is ready, with you in it. Add a row for each person at the table.',
    isDone: s => s.games.some(g => g.players.length >= 2),
  },
  {
    target: 'winner',
    title: 'Click the trophy',
    body: 'This marks who won. In a real game, also use the Hand menu on the same row to pick the hand they made.',
    isDone: s => s.games.some(g => g.players.some(p => p.isWinner)),
  },
  {
    target: 'add-game',
    title: 'Click "Add Game"',
    body: 'Do this each time you play another game that day. Your players carry over.',
    isDone: s => s.games.length >= 2,
  },
  {
    target: 'tab-summary',
    title: 'Open "Statistics"',
    body: 'Your results over time are here.',
    isDone: s => s.activeTab === 'summary',
  },
  {
    target: 'tab-aiSummary',
    title: 'Open "AI Insights"',
    body: 'Once you have recorded some games, come here for tips on how to improve.',
    isDone: s => s.activeTab === 'aiSummary',
  },
];
const LAST_TRACKER_STEP = 4;
const FINISH = STEPS.length;
const PADDING = 6;
const GAP = 12;

type Rect = { top: number; left: number; width: number; height: number };

function findVisible(target: string, scope: string): HTMLElement | null {
  const matches = document.querySelectorAll<HTMLElement>(`${scope}[data-tour="${target}"]`);
  return Array.from(matches).find(el => el.getClientRects().length > 0) ?? null;
}

interface GuidedTourProps extends TourState {
  onClose: () => void;
  onDeleteSession: (oid: string) => Promise<{ error?: string }>;
}

/** Mount to start the tour, unmount to end it. */
export default function GuidedTour({ session, isPending, games, activeTab, onClose, onDeleteSession }: GuidedTourProps) {
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [lostTarget, setLostTarget] = useState<'tab' | 'collapsed' | null>(null);
  const [cardHeight, setCardHeight] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const isFinish = step === FINISH;
  const sessionOid = session?.oid;
  const isDone = !isFinish && STEPS[step].isDone({ session, isPending, games, activeTab });
  // The session was cancelled or deleted part-way through
  const mustRestart = !session && step > 0 && step <= LAST_TRACKER_STEP;

  useEffect(() => {
    if (mustRestart) setStep(0);
    else if (isDone) setStep(s => s + 1);
  }, [mustRestart, isDone, step]);

  // Follow the target as the page scrolls, resizes and re-renders
  useEffect(() => {
    if (isFinish) {
      setRect(null);
      return;
    }
    const { target } = STEPS[step];
    const isInSession = step > 0 && step <= LAST_TRACKER_STEP;
    let frame = 0;
    let scrolledTo: HTMLElement | null = null;

    function track() {
      const scope = isInSession ? `[data-tour-session="${sessionOid}"] ` : '';
      let el = findVisible(target, scope);
      let lost: 'tab' | 'collapsed' | null = null;
      if (!el) {
        el = document.querySelector<HTMLElement>(`[data-tour-session="${sessionOid}"]`);
        lost = 'collapsed';
        if (!el || el.getClientRects().length === 0) {
          el = findVisible('tab-tracker', '');
          lost = 'tab';
        }
      }
      if (el && el !== scrolledTo) {
        scrolledTo = el;
        el.scrollIntoView({ block: 'center', inline: 'center' });
      }
      const r = el?.getBoundingClientRect();
      const next = r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null;
      setRect(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      setLostTarget(lost);
      frame = requestAnimationFrame(track);
    }
    track();
    return () => cancelAnimationFrame(frame);
  }, [step, isFinish, sessionOid]);

  useLayoutEffect(() => {
    setCardHeight(cardRef.current?.offsetHeight ?? 0);
  });

  function handleSkip() {
    // Don't leave a half-made practice session behind without asking
    if (session && !isPending) setStep(FINISH);
    else onClose();
  }

  async function handleDelete() {
    if (!session) return;
    setIsDeleting(true);
    setError(null);
    const { error: deleteError } = await onDeleteSession(session.oid);
    setIsDeleting(false);
    if (deleteError) setError(deleteError);
    else onClose();
  }

  let title: string;
  let body: string;
  if (isFinish) {
    title = "That's it!";
    body = session
      ? 'Do you want to keep the session you just made, or delete it and start fresh? You can replay this tour from your profile menu.'
      : 'You can replay this tour any time from your profile menu.';
  } else if (lostTarget === 'tab') {
    title = 'Go back to "My Tracker"';
    body = 'The next step is on that tab.';
  } else if (lostTarget === 'collapsed') {
    title = 'Open your session';
    body = 'Click the session, then the game inside it, to carry on.';
  } else {
    ({ title, body } = STEPS[step]);
  }

  const cardWidth = Math.min(340, window.innerWidth - 24);
  let cardTop = (window.innerHeight - cardHeight) / 2;
  let cardLeft = (window.innerWidth - cardWidth) / 2;
  if (rect) {
    const below = rect.top + rect.height + PADDING + GAP;
    const above = rect.top - PADDING - GAP - cardHeight;
    const maxTop = window.innerHeight - cardHeight - GAP;
    cardTop = below <= maxTop ? below : above >= GAP ? above : maxTop;
    cardLeft = Math.min(Math.max(rect.left, 12), window.innerWidth - cardWidth - 12);
  }

  // Sits under MUI menus and dialogs (1300) so those stay usable during the tour
  return (
    <>
      <Box
        aria-hidden
        sx={{
          position: 'fixed',
          zIndex: 1200,
          pointerEvents: isFinish ? 'auto' : 'none',
          ...(rect
            ? {
              borderRadius: '0.75rem',
              border: '3px solid',
              borderColor: 'primary.main',
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.5)',
            }
            : { inset: 0, background: 'rgba(0,0,0,0.5)' }),
        }}
        style={rect ? {
          top: rect.top - PADDING,
          left: rect.left - PADDING,
          width: rect.width + PADDING * 2,
          height: rect.height + PADDING * 2,
        } : undefined}
      />
      <Box
        ref={cardRef}
        role="dialog"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        sx={{ position: 'fixed', zIndex: 1201, p: 2, background: '#fff', borderRadius: '1rem', boxShadow: '0 8px 30px rgba(0,0,0,0.25)' }}
        style={{ top: cardTop, left: cardLeft, width: cardWidth }}
      >
        <Box aria-live="polite">
          <Typography id="tour-title" sx={{ fontWeight: 700, mb: 0.5 }}>{title}</Typography>
          <Typography id="tour-body" sx={{ fontSize: '0.875rem', lineHeight: 1.5 }}>{body}</Typography>
        </Box>
        {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mt: 1.5 }}>
          {isFinish ? (
            <>
              {session && (
                <Button size="small" color="error" onClick={handleDelete} disabled={isDeleting}>
                  {isDeleting ? 'Deleting…' : 'Delete it'}
                </Button>
              )}
              <Button size="small" variant="contained" onClick={onClose} disabled={isDeleting} sx={{ ml: 'auto' }}>
                {session ? 'Keep it' : 'Done'}
              </Button>
            </>
          ) : (
            <>
              <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>Step {step + 1} of {STEPS.length}</Typography>
              <Button size="small" onClick={handleSkip} sx={{ color: 'text.secondary' }}>Skip tour</Button>
            </>
          )}
        </Box>
      </Box>
    </>
  );
}

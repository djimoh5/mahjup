import { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { MahjSession } from '../../model/mahj-session.model';
import type { GameRecord, PlayerHand } from '../../model/game.model';
import type { UserSummary } from '../../model/user.model';
import type { League } from '../../model/league.model';
import SessionGroup from './SessionGroup';
import { PlusIcon, RefreshIcon } from './icons/Icons';

interface TrackerTabProps {
  sessions: MahjSession[];
  records: GameRecord[];
  newestSessionId: string | null;
  pendingSessionOids: Set<string>;
  users: UserSummary[];
  usersMap: Record<string, UserSummary>;
  currentUserOid: string;
  onAddSession: () => void;
  onOpenTutorial: () => void;
  onSaveNewSession: (oid: string, patch: Partial<MahjSession>) => Promise<{ error?: string }>;
  onCancelNewSession: (oid: string) => void;
  onUpdateSession: (oid: string, patch: Partial<MahjSession>) => Promise<{ error?: string }>;
  onDeleteSession: (oid: string) => Promise<{ error?: string }>;
  onAddGame: (sessionId: string, sessionPlayers: string[], sessionDate: string) => Promise<{ error?: string }>;
  onUpdate: (id: string, patch: Partial<GameRecord>, skipSave?: boolean) => Promise<{ error?: string }>;
  onDelete: (id: string) => Promise<{ error?: string }>;
  onUserAdded: (newUser: UserSummary) => void;
  onSavePlayerHand: (gameOid: string, idx: number, player: PlayerHand) => Promise<{ error?: string }>;
  onRefresh: () => void;
  isRefreshing: boolean;
  myLeagues: League[];
  onAddToLeague: (sessionId: string, leagueId: string) => Promise<{ error?: string; msg?: string }>;
  onRemoveFromLeague: (sessionId: string) => Promise<{ error?: string }>;
}

export default function TrackerTab({
  sessions, records, newestSessionId, pendingSessionOids, users, usersMap, currentUserOid,
  onAddSession, onOpenTutorial, onSaveNewSession, onCancelNewSession, onUpdateSession, onDeleteSession,
  onAddGame, onUpdate, onDelete, onUserAdded,
  onSavePlayerHand, onRefresh, isRefreshing,
  myLeagues, onAddToLeague, onRemoveFromLeague,
}: TrackerTabProps) {
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(
    () => sessions[0]?.oid ?? null
  );

  useEffect(() => {
    if (newestSessionId) setExpandedSessionId(newestSessionId);
  }, [newestSessionId]);

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 1.5,
          gap: 2,
        }}
      >
        <Button
          variant="contained"
          color="primary"
          onClick={onAddSession}
          data-tour="new-session"
          startIcon={<PlusIcon style={{ width: '1.25rem', height: '1.25rem' }} />}
        >
          New Session
        </Button>
        <Button
          size="small"
          onClick={onRefresh}
          disabled={isRefreshing}
          startIcon={
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                animation: isRefreshing ? 'spin 1s linear infinite' : 'none',
                '@keyframes spin': { from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } },
              }}
            >
              <RefreshIcon style={{ width: '1rem', height: '1rem' }} />
            </Box>
          }
          sx={{
            border: '1px solid rgba(242,171,164,0.55)',
            borderRadius: '0.5rem',
            background: '#fff',
            color: 'text.primary',
            '&:hover': { background: '#f9f9f9' },
          }}
        >
          Refresh
        </Button>
      </Box>

      <Typography sx={{ mb: 2, fontSize: '0.875rem', color: 'rgba(0,0,0,0.7)' }}>
        A <strong>session</strong> is one get-together, like a Tuesday mahj night. Each session holds all the games you play that day.
      </Typography>

      <Stack spacing={2}>
        {sessions.length === 0 && (
          <>
            <ButtonBase
              onClick={onAddSession}
              sx={{
                display: 'block',
                width: '100%',
                p: '2.5rem 1.5rem',
                textAlign: 'center',
                color: 'text.secondary',
                fontSize: '0.9375rem', fontFamily: 'inherit',
                background: 'rgba(255,255,255,0.88)',
                borderRadius: '1rem',
                border: '1px dashed rgba(242,171,164,0.55)',
                backdropFilter: 'blur(8px)',
                '&:hover, &:focus-visible': { borderColor: 'primary.main', background: '#fff' },
              }}
            >
              <PlusIcon style={{ width: '1.75rem', height: '1.75rem', color: '#e8877a' }} />
              <Typography sx={{ fontWeight: 600, color: 'text.primary', mb: 0.5 }}>Create your first session</Typography>
              Pick a date and we'll add your first game. Add another each time you play.
            </ButtonBase>
            <Button size="small" onClick={onOpenTutorial} sx={{ alignSelf: 'center' }}>See how it works</Button>
          </>
        )}
        {sessions.map(session => {
          const sessionGames = records.filter(r => r.sessionId === session.oid);
          const sessionDate = session.dateTime.split('T')[0];
          return (
            <SessionGroup
              key={session.oid}
              session={session}
              games={sessionGames}
              isPending={pendingSessionOids.has(session.oid)}
              isExpanded={expandedSessionId === session.oid}
              onToggle={() => setExpandedSessionId(id => id === session.oid ? null : session.oid)}
              onExpand={() => setExpandedSessionId(session.oid)}
              initialEditing={session.oid === newestSessionId}
              users={users}
              usersMap={usersMap}
              currentUserOid={currentUserOid}
              onAddGame={() => onAddGame(session.oid, session.players, sessionDate)}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onUpdateSession={patch => onUpdateSession(session.oid, patch)}
              onSaveNewSession={patch => onSaveNewSession(session.oid, patch)}
              onCancelNewSession={() => onCancelNewSession(session.oid)}
              onDeleteSession={() => onDeleteSession(session.oid)}
              onUserAdded={onUserAdded}
              onSavePlayerHand={onSavePlayerHand}
              onRefresh={onRefresh}
              isRefreshing={isRefreshing}
              myLeagues={myLeagues}
              onAddToLeague={onAddToLeague}
              onRemoveFromLeague={onRemoveFromLeague}
            />
          );
        })}
      </Stack>
    </>
  );
}

import { useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import type { UserSummary } from '../../model/user.model';
import type { MahjSession } from '../../model/mahj-session.model';
import type { GameRecord } from '../../model/game.model';
import type { GameAnalysis } from '../../model/game-analysis.model';
import { ChevronDownIcon, TrashIcon } from './icons/Icons';
import { resolveDisplayName } from '../utils/user';
import AdminSessionCard from './AdminSessionCard';
import AdminAnalysisCard from './AdminAnalysisCard';

interface AdminUserAccordionProps {
  user: UserSummary;
  isExpanded: boolean;
  onToggle: () => void;
  sessions: MahjSession[];
  records: GameRecord[];
  analyses: GameAnalysis[];
  usersMap: Record<string, UserSummary>;
  onDeleteUser: (oid: string) => Promise<{ error?: string }>;
}

export default function AdminUserAccordion({ user, isExpanded, onToggle, sessions, records, analyses, usersMap, onDeleteUser }: AdminUserAccordionProps) {
  const [expandedItemKey, setExpandedItemKey] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  async function handleConfirmDelete() {
    setIsDeleting(true);
    setDeleteError('');
    const { error } = await onDeleteUser(user.oid);
    setIsDeleting(false);
    if (error) {
      setDeleteError(error);
      return;
    }
    setConfirmOpen(false);
  }

  const userSessions = sessions
    .filter(s =>
      s.userId === user.oid ||
      s.players.includes(user.oid) ||
      records.some(r => r.sessionId === s.oid && r.players.some(p => p.userId === user.oid))
    )
    .sort((a, b) => b.dateTime.localeCompare(a.dateTime));

  const userAnalyses = analyses
    .filter(a => a.userId === user.oid)
    .sort((a, b) => (b._tsu ?? 0) - (a._tsu ?? 0));

  const gameCount = records.filter(r => r.players.some(p => p.userId === user.oid)).length;

  return (
    <Paper sx={{ borderRadius: '1rem', overflow: 'hidden', border: '1px solid rgba(242,171,164,0.55)' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', pr: '0.75rem' }}>
        <ButtonBase
          onClick={onToggle}
          aria-label={isExpanded ? 'Collapse' : 'Expand'}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            flex: 1,
            minWidth: 0,
            px: '1.25rem',
            py: '1rem',
            textAlign: 'left',
          }}
        >
          <ChevronDownIcon
            style={{
              width: '1.125rem',
              height: '1.125rem',
              flexShrink: 0,
              transition: 'transform 0.2s',
              transform: isExpanded ? 'none' : 'rotate(-90deg)',
              color: 'rgba(0,0,0,0.54)',
            }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700, fontSize: '1rem', color: 'text.primary' }}>
              {resolveDisplayName(user.oid, usersMap)}
            </Typography>
            <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>
              {user.username}
            </Typography>
          </Box>
          <Chip label={`${gameCount} game${gameCount === 1 ? '' : 's'}`} size="small" />
          <Chip label={`${userSessions.length} session${userSessions.length === 1 ? '' : 's'}`} size="small" />
        </ButtonBase>
        <IconButton
          size="small"
          aria-label="Delete account"
          onClick={() => setConfirmOpen(true)}
          sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
        >
          <TrashIcon style={{ width: '1rem', height: '1rem' }} />
        </IconButton>
      </Box>

      {isExpanded && (
        <Box sx={{ px: '1.25rem', pb: '1.25rem', borderTop: '1px solid rgba(242,171,164,0.55)', pt: '1rem' }}>
          <Typography sx={{ fontSize: '0.8125rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em', mb: 1 }}>
            AI Insights ({userAnalyses.length})
          </Typography>
          {userAnalyses.length === 0 ? (
            <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary', mb: 3 }}>
              No AI insights generated yet.
            </Typography>
          ) : (
            <Stack spacing={1} sx={{ mb: 3 }}>
              {userAnalyses.map(analysis => {
                const itemKey = `analysis:${analysis.oid}`;
                return (
                  <AdminAnalysisCard
                    key={analysis.oid}
                    analysis={analysis}
                    usersMap={usersMap}
                    isExpanded={expandedItemKey === itemKey}
                    onToggle={() => setExpandedItemKey(k => k === itemKey ? null : itemKey)}
                  />
                );
              })}
            </Stack>
          )}

          <Typography sx={{ fontSize: '0.8125rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em', mb: 1 }}>
            Sessions ({userSessions.length})
          </Typography>
          {userSessions.length === 0 ? (
            <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
              No sessions yet.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {userSessions.map(session => {
                const itemKey = `session:${session.oid}`;
                return (
                  <AdminSessionCard
                    key={session.oid}
                    session={session}
                    games={records.filter(r => r.sessionId === session.oid)}
                    usersMap={usersMap}
                    isExpanded={expandedItemKey === itemKey}
                    onToggle={() => setExpandedItemKey(k => k === itemKey ? null : itemKey)}
                  />
                );
              })}
            </Stack>
          )}
        </Box>
      )}

      <Dialog open={confirmOpen} onClose={() => (isDeleting ? null : setConfirmOpen(false))} maxWidth="xs" fullWidth>
        <DialogTitle>Delete Account?</DialogTitle>
        <DialogContent>
          {deleteError && <Alert severity="error" sx={{ mb: 2 }}>{deleteError}</Alert>}
          <Typography>
            This permanently deletes <strong>{resolveDisplayName(user.oid, usersMap)}</strong>'s account, AI insights, invites, and league memberships.
            Sessions and games they created stay in place for other players. This can't be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)} disabled={isDeleting}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={handleConfirmDelete}
            disabled={isDeleting}
            startIcon={isDeleting ? <CircularProgress size={16} /> : undefined}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}

import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { leagueService, type LeagueMember, type LeagueAddRequestView } from '../services/league.service';
import { LeagueSessionPermission } from '../../model/league.model';
import type { League, LeagueStats } from '../../model/league.model';
import type { MahjSession } from '../../model/mahj-session.model';
import { formatSessionDate } from '../utils/session';
import LeagueSettingsDialog from './LeagueSettingsDialog';
import { PlusIcon } from './icons/Icons';

function displayName(u?: { username?: string; firstName?: string; lastName?: string }): string {
  return [u?.firstName, u?.lastName].filter(Boolean).join(' ') || u?.username || 'Unknown player';
}

function sessionLabel(session?: MahjSession): string {
  if (!session) return 'Session';
  return session.title || formatSessionDate(session.dateTime);
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const sectionSx = { p: '1.25rem', borderRadius: '1rem', border: '1px solid rgba(242,171,164,0.4)' };

interface Props {
  leagueId: string;
  currentUserOid: string;
  sessions: MahjSession[];
  onAddSession: (sessionId: string, leagueId: string) => Promise<{ error?: string; msg?: string }>;
  onBack: () => void;
  onLeagueDeleted: () => void;
}

export default function LeagueDetailPage({ leagueId, currentUserOid, sessions, onAddSession, onBack, onLeagueDeleted }: Props) {
  const [league, setLeague] = useState<League | null>(null);
  const [members, setMembers] = useState<LeagueMember[]>([]);
  const [stats, setStats] = useState<LeagueStats | null>(null);           // owner only
  const [requests, setRequests] = useState<LeagueAddRequestView[]>([]);   // owner only
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [addAnchor, setAddAnchor] = useState<HTMLElement | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirm, setConfirm] = useState<'delete' | 'leave' | null>(null);

  const isOwner = league?.ownerId === currentUserOid;

  async function loadOwnerData() {
    const [statsResult, requestsResult] = await Promise.all([
      leagueService.getStats(leagueId),
      leagueService.getRequests(leagueId),
    ]);
    if (statsResult.stats) setStats(statsResult.stats);
    if (!requestsResult.error) setRequests(requestsResult.requests);
    const err = statsResult.error ?? requestsResult.error;
    if (err) setError(err);
  }

  async function load() {
    const [leagueResult, membersResult] = await Promise.all([
      leagueService.getLeague(leagueId),
      leagueService.getMembers(leagueId),
    ]);
    setLeague(leagueResult.league);
    setMembers(membersResult.members);
    setError(leagueResult.error ?? membersResult.error ?? '');
    if (leagueResult.league?.ownerId === currentUserOid) await loadOwnerData();
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [leagueId]);

  /** Runs one action at a time and reports how it went. Resolves to whether it worked. */
  async function run(action: () => Promise<{ error?: string }>, successNotice = ''): Promise<boolean> {
    setBusy(true);
    setError('');
    setNotice('');
    const { error: err } = await action();
    setBusy(false);
    if (err) setError(err);
    else setNotice(successNotice);
    return !err;
  }

  async function handleInvite() {
    const email = inviteEmail.trim();
    if (!email || busy) return;
    if (await run(() => leagueService.invite(leagueId, email), `Invite sent to ${email}.`)) setInviteEmail('');
  }

  async function handleCopyCode() {
    if (!league) return;
    try {
      await navigator.clipboard.writeText(league.joinCode);
      setNotice('Join code copied.');
    } catch {
      setError('Could not copy the code. You can select it and copy it yourself.');
    }
  }

  async function handleAddSession(session: MahjSession) {
    setAddAnchor(null);
    let pendingMsg: string | undefined;
    const added = await run(async () => {
      const result = await onAddSession(session.oid, leagueId);
      pendingMsg = result.msg;
      return result;
    });
    if (!added) return;
    setNotice(pendingMsg || `${sessionLabel(session)} was added to the league.`);
    if (isOwner) loadOwnerData();
  }

  async function handleRequest(requestId: string, approve: boolean) {
    await run(() => approve ? leagueService.approveRequest(leagueId, requestId) : leagueService.rejectRequest(leagueId, requestId));
    loadOwnerData();
  }

  async function handleConfirmed() {
    const action = confirm;
    const done = await run(() => action === 'delete' ? leagueService.remove(leagueId) : leagueService.leave(leagueId));
    setConfirm(null);
    if (!done) return;
    if (action === 'delete') onLeagueDeleted();
    else onBack();
  }

  const backButton = <Button onClick={onBack} sx={{ mb: 1.5 }}>&larr; All leagues</Button>;

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={32} /></Box>;
  }

  if (!league) {
    return <Box>{backButton}<Alert severity="error">{error || 'League not found'}</Alert></Box>;
  }

  const canAddSession = isOwner || league.sessionPermission !== LeagueSessionPermission.OwnerOnly;
  const availableSessions = sessions.filter(s => s.userId === currentUserOid && !s.leagueId);
  const statsByUser = new Map((stats?.members ?? []).map(m => [m.userId as string, m]));
  // Stats arrive ranked by wins
  const rank = new Map((stats?.members ?? []).map((m, i) => [m.userId as string, i]));
  const rankedMembers = [...members].sort((a, b) => (rank.get(a.oid) ?? 0) - (rank.get(b.oid) ?? 0));

  return (
    <Box>
      {backButton}

      <Stack spacing={2}>
        <Paper sx={sectionSx}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
            <Typography component="h2" variant="h6" sx={{ fontWeight: 700, minWidth: 0, overflowWrap: 'anywhere' }}>{league.title}</Typography>
            {isOwner && <Button size="small" onClick={() => setSettingsOpen(true)} sx={{ flexShrink: 0 }}>Settings</Button>}
          </Box>
          {league.description && <Typography sx={{ color: 'text.secondary' }}>{league.description}</Typography>}

          {canAddSession ? (
            <>
              <Button
                variant="contained"
                onClick={e => setAddAnchor(e.currentTarget)}
                disabled={busy || availableSessions.length === 0}
                startIcon={<PlusIcon style={{ width: '1.25rem', height: '1.25rem' }} />}
                sx={{ mt: 2 }}
              >
                Add a Session
              </Button>
              <Typography sx={{ mt: 1, fontSize: '0.8125rem', color: 'text.secondary' }}>
                {availableSessions.length > 0
                  ? 'Pick one of your sessions, and all its games count toward this league.'
                  : 'You have no sessions left to add. Create one in My Tracker first.'}
              </Typography>
              <Menu anchorEl={addAnchor} open={!!addAnchor} onClose={() => setAddAnchor(null)} slotProps={{ paper: { sx: { maxHeight: 320 } } }}>
                {availableSessions.map(s => (
                  <MenuItem key={s.oid} onClick={() => handleAddSession(s)}>
                    <ListItemText primary={sessionLabel(s)} secondary={s.title ? formatSessionDate(s.dateTime) : undefined} />
                  </MenuItem>
                ))}
              </Menu>
            </>
          ) : (
            <Typography sx={{ mt: 1, fontSize: '0.875rem', color: 'text.secondary' }}>The league owner adds the sessions here.</Typography>
          )}
        </Paper>

        {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
        {notice && <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>}

        {requests.length > 0 && (
          <Paper sx={sectionSx}>
            <Typography component="h3" sx={{ fontWeight: 700 }}>Waiting for your OK</Typography>
            {requests.map(r => (
              <Box key={r.request.oid} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 1 }}>
                <Typography sx={{ flex: '1 1 12rem', fontSize: '0.9375rem' }}>
                  {displayName(r.requestedByUser)} wants to add {sessionLabel(r.session)}
                </Typography>
                <Button size="small" variant="outlined" onClick={() => handleRequest(r.request.oid, true)} disabled={busy}>Approve</Button>
                <Button size="small" color="error" onClick={() => handleRequest(r.request.oid, false)} disabled={busy}>Decline</Button>
              </Box>
            ))}
          </Paper>
        )}

        <Paper sx={sectionSx}>
          <Typography component="h3" sx={{ fontWeight: 700 }}>{isOwner ? 'Standings' : 'Members'}</Typography>
          {stats && (
            <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>
              {plural(stats.gameCount, 'game')} from {plural(stats.sessionCount, 'session')}. Only you can see these results.
            </Typography>
          )}
          {rankedMembers.map(m => {
            const s = statsByUser.get(m.oid);
            return (
              <Box key={m.oid} sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 1.25, borderTop: '1px solid rgba(242,171,164,0.4)', '&:first-of-type': { mt: 1 } }}>
                <Typography sx={{ flexGrow: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                  {displayName(m)}
                  {m.role === 'owner' && <Typography component="span" sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}> (owner)</Typography>}
                </Typography>
                {s && (
                  <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                    <Typography sx={{ fontWeight: 700 }}>{plural(s.wins, 'win')}</Typography>
                    <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>
                      {s.gamesPlayed > 0 ? `${plural(s.gamesPlayed, 'game')}, ${s.winRate}% won` : 'No games yet'}
                    </Typography>
                  </Box>
                )}
              </Box>
            );
          })}
        </Paper>

        {isOwner && (
          <Paper sx={sectionSx}>
            <Typography component="h3" sx={{ fontWeight: 700 }}>Invite people</Typography>
            <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary', mb: 1.5 }}>Share this code, or send an email invite.</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <Typography sx={{ fontWeight: 700, letterSpacing: '0.1em', fontFamily: 'monospace', fontSize: '1.125rem' }}>{league.joinCode}</Typography>
              <Button size="small" onClick={handleCopyCode}>Copy</Button>
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField
                type="email"
                label="Email address"
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleInvite(); }}
                fullWidth
              />
              <Button variant="outlined" onClick={handleInvite} disabled={busy || !inviteEmail.trim()} sx={{ flexShrink: 0 }}>Send</Button>
            </Box>
          </Paper>
        )}

        {!isOwner && (
          <Button color="error" size="small" onClick={() => setConfirm('leave')} sx={{ alignSelf: 'flex-start' }}>Leave League</Button>
        )}
      </Stack>

      {settingsOpen && (
        <LeagueSettingsDialog
          league={league}
          onClose={() => setSettingsOpen(false)}
          onSaved={updated => { setLeague(updated); setSettingsOpen(false); }}
          onDelete={() => { setSettingsOpen(false); setConfirm('delete'); }}
        />
      )}

      <Dialog open={!!confirm} onClose={() => setConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{confirm === 'leave' ? 'Leave this league?' : 'Delete this league?'}</DialogTitle>
        <DialogContent>
          <Typography>
            {confirm === 'leave'
              ? "You'll need to be invited or join again to come back."
              : "Everyone will be removed from the league. Your sessions and games are kept. This can't be undone."}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)} disabled={busy}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleConfirmed} disabled={busy}>{confirm === 'leave' ? 'Leave' : 'Delete'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import { leagueService } from '../services/league.service';
import type { League } from '../../model/league.model';
import type { GameRecord } from '../../model/game.model';
import type { MahjSession } from '../../model/mahj-session.model';
import LeagueCard from './LeagueCard';
import CreateLeagueDialog from './CreateLeagueDialog';
import JoinLeagueDialog from './JoinLeagueDialog';
import LeagueDetailPage from './LeagueDetailPage';
import { PlusIcon } from './icons/Icons';

interface Props {
  currentUserOid: string;
  sessions: MahjSession[];   // saved sessions only
  myLeagues: League[];
  onMyLeaguesChange: (leagues: League[]) => void;
  onAddSession: (sessionId: string, leagueId: string) => Promise<{ error?: string; msg?: string }>;
  onRemoveSession: (sessionId: string) => Promise<{ error?: string }>;
  onGameEdited: (record: GameRecord) => void;
  onCreateSession: () => void;
  onLeagueDeleted: (leagueId: string) => void;
}

export default function LeaguesTab({ currentUserOid, sessions, myLeagues, onMyLeaguesChange, onAddSession, onRemoveSession, onGameEdited, onCreateSession, onLeagueDeleted }: Props) {
  const [publicLeagues, setPublicLeagues] = useState<League[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [selectedLeagueId, setSelectedLeagueId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError('');
    const [{ leagues: pub, error: pubErr }, { leagues: mine, error: mineErr }] = await Promise.all([
      leagueService.getPublic(),
      leagueService.getMine(),
    ]);
    if (!pubErr) setPublicLeagues(pub);
    if (!mineErr) onMyLeaguesChange(mine);
    setError(pubErr ?? mineErr ?? '');
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  // Creating or joining a league always lands you inside it
  function enterLeague(league: League) {
    setCreateOpen(false);
    setJoinOpen(false);
    onMyLeaguesChange([league, ...myLeagues.filter(l => l.oid !== league.oid)]);
    setSelectedLeagueId(league.oid);
  }

  async function handleJoinPublic(leagueId: string) {
    setError('');
    const { league, error: joinError } = await leagueService.joinPublic(leagueId);
    if (league) enterLeague(league);
    else setError(joinError ?? 'Failed to join league');
  }

  function handleBack() {
    setSelectedLeagueId(null);
    load();
  }

  if (selectedLeagueId) {
    return (
      <LeagueDetailPage
        leagueId={selectedLeagueId}
        currentUserOid={currentUserOid}
        sessions={sessions}
        onAddSession={onAddSession}
        onRemoveSession={onRemoveSession}
        onGameEdited={onGameEdited}
        onCreateSession={onCreateSession}
        onBack={handleBack}
        onLeagueDeleted={() => { onLeagueDeleted(selectedLeagueId); handleBack(); }}
      />
    );
  }

  const myLeagueIds = new Set(myLeagues.map(l => l.oid));
  const joinableLeagues = publicLeagues.filter(l => !myLeagueIds.has(l.oid));

  return (
    <Box>
      <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
        <Button variant="contained" startIcon={<PlusIcon style={{ width: '1.25rem', height: '1.25rem' }} />} onClick={() => setCreateOpen(true)}>
          New League
        </Button>
        <Button variant="outlined" onClick={() => setJoinOpen(true)} sx={{ background: '#fff', borderRadius: '0.75rem' }}>Join with Code</Button>
      </Stack>
      <Typography sx={{ mb: 2, fontSize: '0.875rem', color: 'rgba(0,0,0,0.7)' }}>
        A <strong>league</strong> is a group that plays together regularly. Add your sessions to it to keep all the group's games in one place.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading && myLeagues.length === 0 ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={32} /></Box>
      ) : (
        <Stack spacing={1.5}>
          {myLeagues.length === 0 && (
            <Box sx={{ p: '2.5rem 1.5rem', textAlign: 'center', color: 'text.secondary', fontSize: '0.9375rem', background: 'rgba(255,255,255,0.88)', borderRadius: '1rem', border: '1px dashed rgba(242,171,164,0.55)' }}>
              <Typography sx={{ fontWeight: 600, color: 'text.primary', mb: 0.5 }}>You're not in a league yet</Typography>
              Start one for your group, or join with a code from a friend.
            </Box>
          )}
          {myLeagues.map(league => (
            <LeagueCard
              key={league.oid}
              league={league}
              isOwner={league.ownerId === currentUserOid}
              onOpen={() => setSelectedLeagueId(league.oid)}
            />
          ))}

          {joinableLeagues.length > 0 && (
            <Typography component="h2" sx={{ pt: 2, fontWeight: 700 }}>Public leagues you can join</Typography>
          )}
          {joinableLeagues.map(league => (
            <LeagueCard key={league.oid} league={league} isOwner={false} onJoin={() => handleJoinPublic(league.oid)} />
          ))}
        </Stack>
      )}

      <CreateLeagueDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreated={enterLeague} />
      <JoinLeagueDialog open={joinOpen} onClose={() => setJoinOpen(false)} onJoined={enterLeague} />
    </Box>
  );
}

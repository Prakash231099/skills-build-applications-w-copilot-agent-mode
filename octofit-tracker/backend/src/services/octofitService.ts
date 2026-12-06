import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'A valid activity is required');
  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (
    typeof userId !== 'string' ||
    typeof teamId !== 'string' ||
    typeof type !== 'string' ||
    type.trim() === '' ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes <= 0 ||
    !mongoose.isValidObjectId(userId) ||
    !mongoose.isValidObjectId(teamId)
  ) {
    throw httpError(400, 'Invalid activity input');
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw httpError(404, 'User or team not found');

  const points = Math.round(minutes);
  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'A valid team is required');
  const { name, mascot, members } = input as Record<string, unknown>;
  if (typeof name !== 'string' || name.trim() === '') throw httpError(400, 'Team name is required');
  if (typeof mascot !== 'string' || mascot.trim() === '') throw httpError(400, 'Team mascot is required');

  const memberIds: mongoose.Types.ObjectId[] = [];
  if (members !== undefined) {
    if (!Array.isArray(members)) throw httpError(400, 'Team members must be an array');
    for (const member of members) {
      if (typeof member !== 'string' || !mongoose.isValidObjectId(member)) {
        throw httpError(400, 'Invalid team member');
      }
      if (!(await User.exists({ _id: member }))) throw httpError(404, 'Team member not found');
      memberIds.push(new mongoose.Types.ObjectId(member));
    }
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const entries = await Promise.all(teams.map(async (team) => {
    const activities = await Activity.find({ team: team._id }).select('points').lean();
    const totalPoints = activities.reduce((total, activity) => total + (activity.points ?? 0), 0);
    return { teamName: team.name, totalPoints };
  }));

  return entries
    .filter((entry) => typeof entry.teamName === 'string')
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ teamName: entry.teamName, totalPoints: entry.totalPoints, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError(404, 'User not found');

  const recentActivity = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(1).lean();
  const recentType = recentActivity[0]?.type?.toLowerCase();
  const focus = recentType === 'strength'
    ? 'strength'
    : recentType === 'run' || recentType === 'cycle' || user.fitnessGoal === 'endurance'
      ? 'endurance'
      : user.fitnessGoal;

  const workouts = await Workout.find().lean();
  const matching = workouts.filter((workout) => workout.focus?.toLowerCase() === focus?.toLowerCase());
  const others = workouts.filter((workout) => workout.focus?.toLowerCase() !== focus?.toLowerCase());
  const reason = recentType
    ? `Based on your recent ${recentType} activity and ${focus} goal`
    : `Based on your ${focus} fitness goal`;

  return [...matching, ...others].map((workout) => ({ ...workout, reason }));
}

export { User };

const OpenAI = require('openai');
const User = require('../models/User');
const Task = require('../models/Task');
const Habit = require('../models/Habit');
const Goal = require('../models/Goal');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Build context summary for the AI
const buildUserContext = async (userId) => {
  const [tasks, habits, goals] = await Promise.all([
    Task.find({ owner: userId, status: { $ne: 'archived' } })
      .select('title status priority dueDate')
      .sort({ dueDate: 1 })
      .limit(20),
    Habit.find({ owner: userId, isActive: true })
      .select('name currentStreak longestStreak frequency')
      .limit(10),
    Goal.find({ owner: userId, status: 'active' })
      .select('title progress category targetDate')
      .limit(10),
  ]);

  const overdueTasks = tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'done');

  return `
User's current context:
ACTIVE TASKS (${tasks.filter(t => t.status !== 'done').length} open):
${tasks.filter(t => t.status !== 'done').slice(0, 10).map(t =>
  `- [${t.priority}] ${t.title}${t.dueDate ? ` (due: ${new Date(t.dueDate).toDateString()})` : ''}`
).join('\n')}

OVERDUE TASKS (${overdueTasks.length}):
${overdueTasks.map(t => `- ${t.title}`).join('\n') || 'None'}

ACTIVE HABITS:
${habits.map(h => `- ${h.name}: ${h.currentStreak} day streak`).join('\n') || 'None'}

ACTIVE GOALS:
${goals.map(g => `- ${g.title} (${g.progress}% complete, category: ${g.category})`).join('\n') || 'None'}
`.trim();
};

exports.chat = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required' });

    const user = await User.findById(req.user._id);
    const userContext = await buildUserContext(req.user._id);

    // Build conversation history from memory
    const conversationHistory = user.aiMemory.slice(-10).map(m => ({
      role: m.role,
      content: m.content,
    }));

    const systemPrompt = `You are Aura, an intelligent AI life assistant embedded in a personal productivity app. You help users manage their tasks, habits, and goals. You have memory of this user's history and full access to their current productivity data.

${userContext}

Guidelines:
- Be concise, warm, and actionable
- When suggesting tasks or actions, be specific and relevant to their context
- Reference their actual data when helpful
- If they ask about their tasks/habits/goals, use the data provided
- Format responses clearly with bullet points when listing multiple items
- Today is ${new Date().toDateString()}`;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        ...conversationHistory,
        { role: 'user', content: message },
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    const reply = response.choices[0].message.content;

    // Save to memory
    user.addToMemory('user', message);
    user.addToMemory('assistant', reply);
    await user.save({ validateBeforeSave: false });

    res.json({ reply, timestamp: new Date() });
  } catch (err) {
    console.error('AI chat error:', err);
    if (err.status === 429) {
      return res.status(429).json({ error: 'AI is busy, please try again in a moment' });
    }
    res.status(500).json({ error: 'AI assistant unavailable' });
  }
};

exports.getDailyBriefing = async (req, res) => {
  try {
    const userContext = await buildUserContext(req.user._id);
    const user = req.user;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{
        role: 'system',
        content: `You are Aura, a personal AI assistant. Generate a concise daily briefing for ${user.name}. Today is ${new Date().toDateString()}.`,
      }, {
        role: 'user',
        content: `Based on this data, give me a morning briefing with: 1) A short motivational opening (1 sentence), 2) Top 3 priorities for today, 3) Habit check reminder, 4) One insight or tip. Keep it under 150 words.\n\n${userContext}`,
      }],
      max_tokens: 300,
      temperature: 0.8,
    });

    res.json({
      briefing: response.choices[0].message.content,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('Daily briefing error:', err);
    res.status(500).json({ error: 'Could not generate briefing' });
  }
};

exports.suggestTasks = async (req, res) => {
  try {
    const userContext = await buildUserContext(req.user._id);

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{
        role: 'system',
        content: 'You are a productivity AI assistant. Respond ONLY with valid JSON.',
      }, {
        role: 'user',
        content: `Based on this user's goals and current tasks, suggest 3 specific, actionable tasks they should add. Return JSON array: [{"title":"...","priority":"medium","reason":"..."}]\n\n${userContext}`,
      }],
      max_tokens: 300,
      temperature: 0.7,
    });

    const text = response.choices[0].message.content.trim();
    const suggestions = JSON.parse(text.replace(/```json|```/g, ''));

    res.json({ suggestions });
  } catch (err) {
    console.error('Suggest tasks error:', err);
    res.status(500).json({ error: 'Could not generate suggestions' });
  }
};

exports.clearMemory = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { aiMemory: [] });
    res.json({ message: 'AI memory cleared' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear memory' });
  }
};

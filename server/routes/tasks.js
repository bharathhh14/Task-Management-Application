const express = require('express');
const router = express.Router();
const db = require('../database');
const { authMiddleware } = require('../middleware/authMiddleware');

// Helper to safely parse subtasks JSON string or array
function parseSubtasks(subtasks) {
  if (!subtasks) return [];
  if (Array.isArray(subtasks)) return subtasks;
  if (typeof subtasks === 'string') {
    try {
      return JSON.parse(subtasks);
    } catch (e) {
      return [];
    }
  }
  return [];
}

// Log user activity helper
function logActivity(userId, username, action, taskTitle) {
  try {
    db.prepare(`
      INSERT INTO activity_logs (user_id, username, action, task_title)
      VALUES (?, ?, ?, ?)
    `).run(userId, username, action, taskTitle);
  } catch (e) {
    console.error('Failed to log activity:', e);
  }
}

// Seed sample tasks helper for new or empty accounts
function seedUserTasks(userId) {
  const sampleTasks = [
    {
      title: '🚨 Fix Critical Socket.io Reconnection Bug',
      description: 'Investigate edge cases where client WebSocket disconnects during network switching and fails to auto-reconnect.',
      priority: 'urgent',
      status: 'in_progress',
      category: 'Bugfix',
      due_date: '2026-07-31',
      subtasks: JSON.stringify([
        { id: 1, text: 'Reproduce disconnect event in network tab', completed: true },
        { id: 2, text: 'Implement exponential backoff retry in socket.js', completed: true },
        { id: 3, text: 'Add offline banner alert when disconnected', completed: false }
      ])
    },
    {
      title: '🔐 Implement OAuth 2.0 Google & GitHub Login',
      description: 'Expand authentication options to support one-click social login via Passport.js / OAuth2 standard.',
      priority: 'urgent',
      status: 'todo',
      category: 'Security',
      due_date: '2026-08-01',
      subtasks: JSON.stringify([
        { id: 1, text: 'Register OAuth application keys on Google Cloud Console', completed: false },
        { id: 2, text: 'Add Passport Google Strategy middleware', completed: false },
        { id: 3, text: 'Create social login UI buttons on AuthModal', completed: false }
      ])
    },
    {
      title: '🚀 Optimize SQLite Queries & WAL Journal Mode',
      description: 'Benchmarking database queries for task filtering. Ensure indices exist on user_id, status, and priority columns.',
      priority: 'high',
      status: 'completed',
      category: 'Database',
      due_date: '2026-07-29',
      subtasks: JSON.stringify([
        { id: 1, text: 'Enable SQLite PRAGMA journal_mode = WAL', completed: true },
        { id: 2, text: 'Add composite index on (user_id, status)', completed: true },
        { id: 3, text: 'Measure query latency under 1000 items', completed: true }
      ])
    },
    {
      title: '🎨 Redesign Kanban Card Glassmorphism Elevation',
      description: 'Enhance visual card hierarchy with glowing borders on hover, priority badge colors, and smooth drag animations.',
      priority: 'high',
      status: 'review',
      category: 'UI/UX Design',
      due_date: '2026-08-02',
      subtasks: JSON.stringify([
        { id: 1, text: 'Craft custom HSL CSS color variables for dark/light themes', completed: true },
        { id: 2, text: 'Add backdrop-filter blur and subtle box-shadow', completed: true },
        { id: 3, text: 'Test card hover states on 4K & Mobile viewports', completed: true }
      ])
    },
    {
      title: '📊 Build Dynamic Subtask Progress Indicator',
      description: 'Calculate subtask completion percentage dynamically and display progress bar on Kanban & List cards.',
      priority: 'high',
      status: 'in_progress',
      category: 'Feature',
      due_date: '2026-08-03',
      subtasks: JSON.stringify([
        { id: 1, text: 'Compute completed/total ratio in Kanban card', completed: true },
        { id: 2, text: 'Add smooth CSS width transition on bar', completed: true },
        { id: 3, text: 'Support instant subtask toggle inside TaskModal', completed: false }
      ])
    },
    {
      title: '📱 Mobile Touch Drag-and-Drop Optimization',
      description: 'Ensure HTML5 drag events or fallback touch handlers function smoothly on iOS Safari and Android Chrome.',
      priority: 'medium',
      status: 'review',
      category: 'Mobile',
      due_date: '2026-08-04',
      subtasks: JSON.stringify([
        { id: 1, text: 'Add touchmove and touchend event handlers', completed: true },
        { id: 2, text: 'Increase touch target padding for action buttons', completed: true },
        { id: 3, text: 'Verify responsive bottom drawer modal on small screens', completed: true }
      ])
    },
    {
      title: '📈 Product Analytics & Metric Visualizations',
      description: 'Render productivity completion ring using SVG gradients, status breakdown cards, and real-time activity stream.',
      priority: 'medium',
      status: 'completed',
      category: 'Analytics',
      due_date: '2026-07-30',
      subtasks: JSON.stringify([
        { id: 1, text: 'Create GET /api/tasks/analytics endpoint', completed: true },
        { id: 2, text: 'Build animated SVG circular progress ring', completed: true },
        { id: 3, text: 'Connect live activity log database feed', completed: true }
      ])
    },
    {
      title: '🔔 Add Email & Web Push Notifications for Due Tasks',
      description: 'Schedule automated background cron job to alert users 24 hours before a task due date expires.',
      priority: 'medium',
      status: 'todo',
      category: 'Notification',
      due_date: '2026-08-06',
      subtasks: JSON.stringify([
        { id: 1, text: 'Setup Nodemailer transporter module', completed: false },
        { id: 2, text: 'Create node-cron scheduled job for daily check', completed: false },
        { id: 3, text: 'Design responsive HTML email notification template', completed: false }
      ])
    },
    {
      title: '📂 Export Task Data to CSV & PDF Report',
      description: 'Allow users to download their task history, completion metrics, and category summaries in CSV/PDF format.',
      priority: 'low',
      status: 'todo',
      category: 'Reporting',
      due_date: '2026-08-10',
      subtasks: JSON.stringify([
        { id: 1, text: 'Add CSV generation function in backend', completed: false },
        { id: 2, text: 'Include Download PDF report button in Analytics tab', completed: false }
      ])
    },
    {
      title: '🏷️ Customizable Task Tags & Color Labels',
      description: 'Enable users to create custom tags (e.g. #Sprint1, #Frontend, #UrgentFix) with custom picker colors.',
      priority: 'low',
      status: 'todo',
      category: 'Feature',
      due_date: '2026-08-12',
      subtasks: JSON.stringify([
        { id: 1, text: 'Update database schema for tags table', completed: false },
        { id: 2, text: 'Add tag filter pills to top filter bar', completed: false }
      ])
    },
    {
      title: '🧹 Automatic Archiving of Completed Tasks',
      description: 'Optionally move completed tasks older than 30 days into an Archive view to keep active Kanban board clean.',
      priority: 'low',
      status: 'todo',
      category: 'Maintenance',
      due_date: '2026-08-15',
      subtasks: JSON.stringify([
        { id: 1, text: 'Create archived column in tasks table', completed: false },
        { id: 2, text: 'Add Restore/Archive bulk actions', completed: false }
      ])
    }
  ];

  const insertTask = db.prepare(`
    INSERT INTO tasks (user_id, title, description, priority, status, category, due_date, subtasks)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const t of sampleTasks) {
    insertTask.run(userId, t.title, t.description, t.priority, t.status, t.category, t.due_date, t.subtasks);
  }
}

// GET /api/tasks - Get all tasks with optional search/filtering
router.get('/', authMiddleware, (req, res) => {
  try {
    const { search, status, priority, category } = req.query;
    
    // Check if user currently has 0 total tasks. If so, auto-seed sample tasks for them!
    const userTaskCount = db.prepare('SELECT COUNT(*) as count FROM tasks WHERE user_id = ?').get(req.user.id);
    if (userTaskCount.count === 0 && !search && (!status || status === 'all') && (!priority || priority === 'all') && (!category || category === 'all')) {
      seedUserTasks(req.user.id);
    }

    let query = 'SELECT * FROM tasks WHERE user_id = ?';
    const params = [req.user.id];

    if (status && status !== 'all') {
      query += ' AND status = ?';
      params.push(status);
    }
    if (priority && priority !== 'all') {
      query += ' AND priority = ?';
      params.push(priority);
    }
    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }
    if (search) {
      query += ' AND (title LIKE ? OR description LIKE ? OR category LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    query += " ORDER BY CASE priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, created_at DESC";

    const rawTasks = db.prepare(query).all(...params);
    
    // Parse subtasks JSON text safely into array
    const tasks = rawTasks.map(t => ({
      ...t,
      subtasks: parseSubtasks(t.subtasks)
    }));

    res.json({ tasks });
  } catch (err) {
    console.error('Error fetching tasks:', err);
    res.status(500).json({ error: 'Failed to fetch tasks.' });
  }
});

// POST /api/tasks/seed - Explicit endpoint to seed sample tasks for user
router.post('/seed', authMiddleware, (req, res) => {
  try {
    seedUserTasks(req.user.id);
    const rawTasks = db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
    const tasks = rawTasks.map(t => ({
      ...t,
      subtasks: parseSubtasks(t.subtasks)
    }));
    
    const io = req.app.get('io');
    if (io) {
      io.emit('task_created', { task: { title: 'Sample Tasks Set' }, user: req.user.username });
    }

    res.json({ message: 'Sample tasks populated successfully', tasks });
  } catch (err) {
    res.status(500).json({ error: 'Failed to seed tasks.' });
  }
});

// GET /api/tasks/analytics - Dashboard stats
router.get('/analytics', authMiddleware, (req, res) => {
  try {
    const userId = req.user.id;
    const tasks = db.prepare('SELECT * FROM tasks WHERE user_id = ?').all(userId);

    const today = new Date().toISOString().split('T')[0];

    const stats = {
      total: tasks.length,
      todo: tasks.filter(t => t.status === 'todo').length,
      in_progress: tasks.filter(t => t.status === 'in_progress').length,
      review: tasks.filter(t => t.status === 'review').length,
      completed: tasks.filter(t => t.status === 'completed').length,
      urgent: tasks.filter(t => t.priority === 'urgent').length,
      high: tasks.filter(t => t.priority === 'high').length,
      overdue: tasks.filter(t => t.due_date && t.due_date < today && t.status !== 'completed').length
    };

    res.json({ stats });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate task analytics.' });
  }
});

// GET /api/tasks/activity - Activity log feed
router.get('/activity', authMiddleware, (req, res) => {
  try {
    const logs = db.prepare('SELECT * FROM activity_logs ORDER BY timestamp DESC LIMIT 20').all();
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch activity logs.' });
  }
});

// POST /api/tasks - Create a new task
router.post('/', authMiddleware, (req, res) => {
  try {
    const { title, description, priority, status, category, due_date, subtasks } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({ error: 'Task title is required.' });
    }

    const subtasksJson = JSON.stringify(subtasks || []);

    const stmt = db.prepare(`
      INSERT INTO tasks (user_id, title, description, priority, status, category, due_date, subtasks)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      req.user.id,
      title.trim(),
      description || '',
      priority || 'medium',
      status || 'todo',
      category || 'General',
      due_date || null,
      subtasksJson
    );

    const newTask = {
      id: info.lastInsertRowid,
      user_id: req.user.id,
      title: title.trim(),
      description: description || '',
      priority: priority || 'medium',
      status: status || 'todo',
      category: category || 'General',
      due_date: due_date || null,
      subtasks: subtasks || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    logActivity(req.user.id, req.user.username, 'created task', newTask.title);

    const io = req.app.get('io');
    if (io) {
      io.emit('task_created', { task: newTask, user: req.user.username });
    }

    res.status(201).json({ task: newTask });
  } catch (err) {
    console.error('Error creating task:', err);
    res.status(500).json({ error: 'Failed to create task.' });
  }
});

// PUT /api/tasks/:id - Update full task
router.put('/:id', authMiddleware, (req, res) => {
  try {
    const taskId = req.params.id;
    const { title, description, priority, status, category, due_date, subtasks } = req.body;

    const existing = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(taskId, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Task not found or unauthorized.' });
    }

    const subtasksJson = JSON.stringify(subtasks || []);

    db.prepare(`
      UPDATE tasks 
      SET title = ?, description = ?, priority = ?, status = ?, category = ?, due_date = ?, subtasks = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(
      title.trim(),
      description || '',
      priority || existing.priority,
      status || existing.status,
      category || existing.category,
      due_date || null,
      subtasksJson,
      taskId,
      req.user.id
    );

    const updatedTask = {
      ...existing,
      title: title.trim(),
      description: description || '',
      priority: priority || existing.priority,
      status: status || existing.status,
      category: category || existing.category,
      due_date: due_date || null,
      subtasks: subtasks || [],
      updated_at: new Date().toISOString()
    };

    logActivity(req.user.id, req.user.username, 'updated task', updatedTask.title);

    const io = req.app.get('io');
    if (io) {
      io.emit('task_updated', { task: updatedTask, user: req.user.username });
    }

    res.json({ task: updatedTask });
  } catch (err) {
    console.error('Error updating task:', err);
    res.status(500).json({ error: 'Failed to update task.' });
  }
});

// PATCH /api/tasks/:id/status - Quick status update
router.patch('/:id/status', authMiddleware, (req, res) => {
  try {
    const taskId = req.params.id;
    const { status } = req.body;

    if (!['todo', 'in_progress', 'review', 'completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const existing = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(taskId, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Task not found or unauthorized.' });
    }

    db.prepare(`
      UPDATE tasks 
      SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(status, taskId, req.user.id);

    const updatedTask = {
      ...existing,
      status,
      subtasks: parseSubtasks(existing.subtasks),
      updated_at: new Date().toISOString()
    };

    logActivity(req.user.id, req.user.username, `moved status to ${status.replace('_', ' ')}`, updatedTask.title);

    const io = req.app.get('io');
    if (io) {
      io.emit('task_status_changed', { taskId, status, task: updatedTask, user: req.user.username });
    }

    res.json({ task: updatedTask });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status.' });
  }
});

// DELETE /api/tasks/:id - Delete a task
router.delete('/:id', authMiddleware, (req, res) => {
  try {
    const taskId = req.params.id;
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(taskId, req.user.id);
    
    if (!existing) {
      return res.status(404).json({ error: 'Task not found or unauthorized.' });
    }

    db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(taskId, req.user.id);

    logActivity(req.user.id, req.user.username, 'deleted task', existing.title);

    const io = req.app.get('io');
    if (io) {
      io.emit('task_deleted', { taskId: Number(taskId), user: req.user.username });
    }

    res.json({ message: 'Task deleted successfully.', taskId: Number(taskId) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete task.' });
  }
});

module.exports = router;

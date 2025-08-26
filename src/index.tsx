import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import type { D1Database } from '@cloudflare/workers-types'

type Bindings = {
  DB: D1Database
}

const app = new Hono<{ Bindings: Bindings }>()

// Enable CORS for all API routes
app.use('/tables/*', cors({
  origin: '*',
  allowHeaders: ['Content-Type'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}))

// Helper function to generate UUID
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c == 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

// ========================================
// Departments API
// ========================================

// GET all departments
app.get('/tables/departments', async (c) => {
  try {
    const db = c.env.DB
    const { results } = await db.prepare('SELECT * FROM departments ORDER BY order_index, created_at').all()
    return c.json({ data: results || [] })
  } catch (error) {
    console.error('Error fetching departments:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to fetch departments' } }, 500)
  }
})

// GET single department
app.get('/tables/departments/:id', async (c) => {
  try {
    const db = c.env.DB
    const id = c.req.param('id')
    const result = await db.prepare('SELECT * FROM departments WHERE id = ?').bind(id).first()
    
    if (!result) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Department not found' } }, 404)
    }
    
    return c.json({ data: result })
  } catch (error) {
    console.error('Error fetching department:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to fetch department' } }, 500)
  }
})

// POST new department
app.post('/tables/departments', async (c) => {
  try {
    const db = c.env.DB
    const body = await c.req.json()
    
    const department = {
      id: body.id || generateUUID(),
      name: body.name,
      description: body.description || '',
      color: body.color || '#3b82f6',
      order_index: body.order_index || 0,
      created_at: body.created_at || Date.now(),
      updated_at: body.updated_at || Date.now()
    }
    
    await db.prepare(`
      INSERT INTO departments (id, name, description, color, order_index, created_at, updated_at) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).bind(
      department.id,
      department.name,
      department.description,
      department.color,
      department.order_index,
      department.created_at,
      department.updated_at
    ).run()
    
    return c.json({ data: department }, 201)
  } catch (error) {
    console.error('Error creating department:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to create department' } }, 500)
  }
})

// PUT update department
app.put('/tables/departments/:id', async (c) => {
  try {
    const db = c.env.DB
    const id = c.req.param('id')
    const body = await c.req.json()
    
    body.updated_at = Date.now()
    
    const fields = Object.keys(body).filter(key => key !== 'id')
    const values = fields.map(key => body[key])
    values.push(id)
    
    const setClause = fields.map(field => `${field} = ?`).join(', ')
    
    await db.prepare(`UPDATE departments SET ${setClause} WHERE id = ?`).bind(...values).run()
    
    return c.json({ data: { id, ...body } })
  } catch (error) {
    console.error('Error updating department:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to update department' } }, 500)
  }
})

// DELETE department
app.delete('/tables/departments/:id', async (c) => {
  try {
    const db = c.env.DB
    const id = c.req.param('id')
    
    await db.prepare('DELETE FROM departments WHERE id = ?').bind(id).run()
    
    return c.json({ data: { id } })
  } catch (error) {
    console.error('Error deleting department:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to delete department' } }, 500)
  }
})

// ========================================
// Employees API
// ========================================

// GET all employees
app.get('/tables/employees', async (c) => {
  try {
    const db = c.env.DB
    const { results } = await db.prepare('SELECT * FROM employees ORDER BY created_at DESC').all()
    return c.json({ data: results || [] })
  } catch (error) {
    console.error('Error fetching employees:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to fetch employees' } }, 500)
  }
})

// GET single employee
app.get('/tables/employees/:id', async (c) => {
  try {
    const db = c.env.DB
    const id = c.req.param('id')
    const result = await db.prepare('SELECT * FROM employees WHERE id = ?').bind(id).first()
    
    if (!result) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Employee not found' } }, 404)
    }
    
    return c.json({ data: result })
  } catch (error) {
    console.error('Error fetching employee:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to fetch employee' } }, 500)
  }
})

// POST new employee
app.post('/tables/employees', async (c) => {
  try {
    const db = c.env.DB
    const body = await c.req.json()
    
    const employee = {
      id: body.id || generateUUID(),
      name: body.name,
      department: body.department || '',
      position: body.position || '',
      email: body.email || '',
      avatar_url: body.avatar_url || null,
      created_at: body.created_at || Date.now(),
      updated_at: body.updated_at || Date.now()
    }
    
    await db.prepare(`
      INSERT INTO employees (id, name, department, position, email, avatar_url, created_at, updated_at) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      employee.id,
      employee.name,
      employee.department,
      employee.position,
      employee.email,
      employee.avatar_url,
      employee.created_at,
      employee.updated_at
    ).run()
    
    return c.json({ data: employee }, 201)
  } catch (error) {
    console.error('Error creating employee:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to create employee' } }, 500)
  }
})

// PUT update employee
app.put('/tables/employees/:id', async (c) => {
  try {
    const db = c.env.DB
    const id = c.req.param('id')
    const body = await c.req.json()
    
    body.updated_at = Date.now()
    
    const fields = Object.keys(body).filter(key => key !== 'id')
    const values = fields.map(key => body[key])
    values.push(id)
    
    const setClause = fields.map(field => `${field} = ?`).join(', ')
    
    await db.prepare(`UPDATE employees SET ${setClause} WHERE id = ?`).bind(...values).run()
    
    return c.json({ data: { id, ...body } })
  } catch (error) {
    console.error('Error updating employee:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to update employee' } }, 500)
  }
})

// DELETE employee
app.delete('/tables/employees/:id', async (c) => {
  try {
    const db = c.env.DB
    const id = c.req.param('id')
    
    await db.prepare('DELETE FROM employees WHERE id = ?').bind(id).run()
    
    return c.json({ data: { id } })
  } catch (error) {
    console.error('Error deleting employee:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to delete employee' } }, 500)
  }
})

// ========================================
// Teams API
// ========================================

// GET all teams
app.get('/tables/teams', async (c) => {
  try {
    const db = c.env.DB
    const { results } = await db.prepare('SELECT * FROM teams ORDER BY created_at DESC').all()
    return c.json({ data: results || [] })
  } catch (error) {
    console.error('Error fetching teams:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to fetch teams' } }, 500)
  }
})

// GET single team
app.get('/tables/teams/:id', async (c) => {
  try {
    const db = c.env.DB
    const id = c.req.param('id')
    const result = await db.prepare('SELECT * FROM teams WHERE id = ?').bind(id).first()
    
    if (!result) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Team not found' } }, 404)
    }
    
    return c.json({ data: result })
  } catch (error) {
    console.error('Error fetching team:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to fetch team' } }, 500)
  }
})

// POST new team
app.post('/tables/teams', async (c) => {
  try {
    const db = c.env.DB
    const body = await c.req.json()
    
    const team = {
      id: body.id || generateUUID(),
      name: body.name,
      description: body.description || '',
      color: body.color || '#ef4444',
      created_at: body.created_at || Date.now(),
      updated_at: body.updated_at || Date.now()
    }
    
    await db.prepare(`
      INSERT INTO teams (id, name, description, color, created_at, updated_at) 
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(
      team.id,
      team.name,
      team.description,
      team.color,
      team.created_at,
      team.updated_at
    ).run()
    
    return c.json({ data: team }, 201)
  } catch (error) {
    console.error('Error creating team:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to create team' } }, 500)
  }
})

// PUT update team
app.put('/tables/teams/:id', async (c) => {
  try {
    const db = c.env.DB
    const id = c.req.param('id')
    const body = await c.req.json()
    
    body.updated_at = Date.now()
    
    const fields = Object.keys(body).filter(key => key !== 'id')
    const values = fields.map(key => body[key])
    values.push(id)
    
    const setClause = fields.map(field => `${field} = ?`).join(', ')
    
    await db.prepare(`UPDATE teams SET ${setClause} WHERE id = ?`).bind(...values).run()
    
    return c.json({ data: { id, ...body } })
  } catch (error) {
    console.error('Error updating team:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to update team' } }, 500)
  }
})

// DELETE team
app.delete('/tables/teams/:id', async (c) => {
  try {
    const db = c.env.DB
    const id = c.req.param('id')
    
    await db.prepare('DELETE FROM teams WHERE id = ?').bind(id).run()
    
    return c.json({ data: { id } })
  } catch (error) {
    console.error('Error deleting team:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to delete team' } }, 500)
  }
})

// ========================================
// Team Members API
// ========================================

// GET all team members
app.get('/tables/team_members', async (c) => {
  try {
    const db = c.env.DB
    const { results } = await db.prepare('SELECT * FROM team_members ORDER BY created_at DESC').all()
    return c.json({ data: results || [] })
  } catch (error) {
    console.error('Error fetching team members:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to fetch team members' } }, 500)
  }
})

// POST new team member
app.post('/tables/team_members', async (c) => {
  try {
    const db = c.env.DB
    const body = await c.req.json()
    
    const teamMember = {
      id: body.id || generateUUID(),
      team_id: body.team_id,
      employee_id: body.employee_id,
      role: body.role || 'メンバー',
      created_at: body.created_at || Date.now(),
      updated_at: body.updated_at || Date.now()
    }
    
    // Check if the relationship already exists
    const existing = await db.prepare(
      'SELECT * FROM team_members WHERE team_id = ? AND employee_id = ?'
    ).bind(teamMember.team_id, teamMember.employee_id).first()
    
    if (existing) {
      return c.json({ error: { code: 'DUPLICATE', message: 'Team member relationship already exists' } }, 409)
    }
    
    await db.prepare(`
      INSERT INTO team_members (id, team_id, employee_id, role, created_at, updated_at) 
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(
      teamMember.id,
      teamMember.team_id,
      teamMember.employee_id,
      teamMember.role,
      teamMember.created_at,
      teamMember.updated_at
    ).run()
    
    return c.json({ data: teamMember }, 201)
  } catch (error) {
    console.error('Error creating team member:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to create team member' } }, 500)
  }
})

// DELETE team member
app.delete('/tables/team_members/:id', async (c) => {
  try {
    const db = c.env.DB
    const id = c.req.param('id')
    
    await db.prepare('DELETE FROM team_members WHERE id = ?').bind(id).run()
    
    return c.json({ data: { id } })
  } catch (error) {
    console.error('Error deleting team member:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to delete team member' } }, 500)
  }
})

// ========================================
// Operation History API
// ========================================

// GET all operation history
app.get('/tables/operation_history', async (c) => {
  try {
    const db = c.env.DB
    const { results } = await db.prepare(
      'SELECT * FROM operation_history ORDER BY timestamp DESC, created_at DESC LIMIT 100'
    ).all()
    return c.json({ data: results || [] })
  } catch (error) {
    console.error('Error fetching operation history:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to fetch operation history' } }, 500)
  }
})

// POST new operation history
app.post('/tables/operation_history', async (c) => {
  try {
    const db = c.env.DB
    const body = await c.req.json()
    
    const operation = {
      id: body.id || generateUUID(),
      operation_type: body.operation_type,
      target_type: body.target_type,
      target_name: body.target_name || '',
      description: body.description || '',
      timestamp: body.timestamp || new Date().toISOString(),
      created_at: body.created_at || Date.now(),
      updated_at: body.updated_at || Date.now()
    }
    
    await db.prepare(`
      INSERT INTO operation_history (id, operation_type, target_type, target_name, description, timestamp, created_at, updated_at) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      operation.id,
      operation.operation_type,
      operation.target_type,
      operation.target_name,
      operation.description,
      operation.timestamp,
      operation.created_at,
      operation.updated_at
    ).run()
    
    return c.json({ data: operation }, 201)
  } catch (error) {
    console.error('Error creating operation history:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to create operation history' } }, 500)
  }
})

// DELETE operation history
app.delete('/tables/operation_history/:id', async (c) => {
  try {
    const db = c.env.DB
    const id = c.req.param('id')
    
    await db.prepare('DELETE FROM operation_history WHERE id = ?').bind(id).run()
    
    return c.json({ data: { id } })
  } catch (error) {
    console.error('Error deleting operation history:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to delete operation history' } }, 500)
  }
})

// DELETE all operation history
app.delete('/tables/operation_history', async (c) => {
  try {
    const db = c.env.DB
    
    await db.prepare('DELETE FROM operation_history').run()
    
    return c.json({ data: { message: 'All operation history deleted' } })
  } catch (error) {
    console.error('Error deleting all operation history:', error)
    return c.json({ error: { code: 'DB_ERROR', message: 'Failed to delete all operation history' } }, 500)
  }
})

// Serve static files for frontend
app.use('/static/*', async (c) => {
  const path = c.req.path.replace('/static/', '')
  try {
    const url = new URL(c.req.url)
    return await serveStatic({ root: './' })(c)
  } catch (e) {
    return c.notFound()
  }
})

// Serve index.html for root
app.get('/', async (c) => {
  // For now, redirect to the API documentation
  return c.html(`
    <!DOCTYPE html>
    <html lang="ja">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>チーム管理システム API</title>
        <script src="https://cdn.tailwindcss.com"></script>
    </head>
    <body class="bg-gray-100 p-8">
        <div class="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow">
            <h1 class="text-3xl font-bold text-gray-800 mb-4">チーム管理システム API</h1>
            <p class="text-gray-600 mb-6">このAPIサーバーは正常に動作しています。</p>
            <div class="space-y-4">
                <div>
                    <h2 class="text-xl font-semibold text-gray-700 mb-2">利用可能なエンドポイント:</h2>
                    <ul class="list-disc list-inside text-gray-600">
                        <li>GET /tables/employees - 社員一覧</li>
                        <li>GET /tables/teams - チーム一覧</li>
                        <li>GET /tables/departments - 部署一覧</li>
                        <li>GET /tables/team_members - チームメンバー関係</li>
                        <li>GET /tables/operation_history - 操作履歴</li>
                    </ul>
                </div>
                <div class="mt-6">
                    <a href="/index.html" class="inline-block bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg">アプリケーションを開く</a>
                </div>
            </div>
        </div>
    </body>
    </html>
  `)
})

// Serve the main application
app.get('/index.html', serveStatic({ path: './index.html' }))

// Serve all static files directly
app.get('/*', async (c) => {
  const path = c.req.path
  
  // If it's a file extension, try to serve as static
  if (path.includes('.')) {
    try {
      return await serveStatic({ root: './' })(c)
    } catch (e) {
      return c.notFound()
    }
  }
  
  return c.notFound()
})

export default app
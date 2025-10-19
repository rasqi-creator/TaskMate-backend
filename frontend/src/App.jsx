import React, { useEffect, useState } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API || 'http://localhost:4000';

function formatDateInput(dtStr) {
  if (!dtStr) return '';
  const d = new Date(dtStr);
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off*60000);
  return local.toISOString().slice(0,16);
}

export default function App(){
  const [courses, setCourses] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({title:'', courseId:'', description:'', deadline:'', remindDays:'2,1'});
  const [courseName, setCourseName] = useState('');
  const [editing, setEditing] = useState(null);

  useEffect(()=>{ fetchDB(); },[]);

  async function fetchDB(){
    try {
      const res = await axios.get(`${API}/api/db`);
      setCourses(res.data.courses||[]);
      setTasks(res.data.tasks||[]);
    } catch (e) {
      console.error('Failed to fetch DB', e);
    }
  }

  async function addCourse(){
    if(!courseName) return alert('isi dulu');
    await axios.post(`${API}/api/course`, {name:courseName});
    setCourseName(''); fetchDB();
  }

  async function addTask(e){
    e.preventDefault();
    if(!form.title || !form.courseId || !form.deadline) return alert('lengkapi form');
    setLoading(true);
    const remindDays = form.remindDays.split(',').map(s=>parseFloat(s.trim())).filter(Boolean);
    await axios.post(`${API}/api/task`, {...form, remindDays});
    setForm({title:'', courseId:'', description:'', deadline:'', remindDays:'2,1'});
    setLoading(false);
    fetchDB();
  }

  async function deleteTask(id){
    if(!confirm('Yakin mau hapus tugas ini?')) return;
    await axios.delete(`${API}/api/task/${id}`);
    fetchDB();
  }

  function startEdit(task){
    setEditing(task);
    setForm({title:task.title, courseId:task.courseId, description:task.description, deadline: formatDateInput(task.deadline), remindDays: (task.remindDays||[2,1]).join(',')});
    window.scrollTo({top:0, behavior:'smooth'});
  }

  async function saveEdit(e){
    e.preventDefault();
    const id = editing.id;
    const remindDays = form.remindDays.split(',').map(s=>parseFloat(s.trim())).filter(Boolean);
    await axios.put(`${API}/api/task/${id}`, {...form, remindDays});
    setEditing(null);
    setForm({title:'', courseId:'', description:'', deadline:'', remindDays:'2,1'});
    fetchDB();
  }

  return (
    <div className="min-h-screen p-6 font-sans">
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">TaskMate</h1>
          <p className="opacity-70">WA bot personal • H-2 / H-1 reminders</p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="col-span-1 card p-4 rounded-2xl">
            <h2 className="font-semibold mb-2">{editing? 'Edit Task':'Add Course & Task'}</h2>

            <div className="mb-3">
              <input value={courseName} onChange={e=>setCourseName(e.target.value)} placeholder="Nama mata kuliah" className="w-full p-2 rounded bg-black/40 mb-2" />
              <button onClick={addCourse} className="w-full py-2 bg-indigo-600 rounded">Add Course</button>
            </div>

            <hr className="my-3 opacity-20" />

            <form onSubmit={editing? saveEdit : addTask} className="space-y-2">
              <input className="w-full p-2 rounded bg-black/40" placeholder="Judul tugas" value={form.title} onChange={e=>setForm({...form, title:e.target.value})} />
              <select className="w-full p-2 rounded bg-black/40" value={form.courseId} onChange={e=>setForm({...form, courseId:e.target.value})}>
                <option value="">Pilih mata kuliah</option>
                {courses.map(c=> <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <textarea className="w-full p-2 rounded bg-black/40" placeholder="Deskripsi (opsional)" value={form.description} onChange={e=>setForm({...form, description:e.target.value})}></textarea>
              <input type="datetime-local" className="w-full p-2 rounded bg-black/40" value={form.deadline} onChange={e=>setForm({...form, deadline:e.target.value})} />
              <input className="w-full p-2 rounded bg-black/40" placeholder="Remind days, comma separated e.g. 2,1 or 0.01 for quick test" value={form.remindDays} onChange={e=>setForm({...form, remindDays:e.target.value})} />
              <button className="w-full py-2 bg-green-600 rounded">{editing? 'Save Changes':'Add Task'}</button>
              {editing && <button type="button" onClick={()=>{ setEditing(null); setForm({title:'', courseId:'', description:'', deadline:'', remindDays:'2,1'}) }} className="w-full py-2 bg-gray-600 rounded mt-2">Cancel</button>}
            </form>
          </div>

          <div className="col-span-2 card p-4 rounded-2xl">
            <h2 className="font-semibold mb-4">Dashboard</h2>
            <div className="grid gap-3">
              {tasks.length===0 && <div className="opacity-60">Belum ada tugas</div>}
              {tasks.map(t => {
                const course = courses.find(c=>c.id===t.courseId);
                const dl = new Date(t.deadline);
                const now = new Date();
                const diffMs = dl - now;
                const diffDays = Math.ceil(diffMs/(1000*60*60*24));
                const diffHours = Math.ceil(diffMs/(1000*60*60));
                const urgent = diffHours <= 24;
                return (
                  <div key={t.id} className={`p-3 rounded ${urgent? 'bg-red-700/30' : 'bg-black/40'}`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="text-lg font-semibold">{t.title}</div>
                        <div className="text-sm opacity-70">{course?course.name:'(Unknown)'} • {t.description}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm">{dl.toLocaleString()}</div>
                        <div className="text-xs opacity-80">H-{diffDays} • {diffHours} jam</div>
                        <div className="flex gap-2 mt-2 justify-end">
                          <button onClick={()=>startEdit(t)} className="px-2 py-1 bg-yellow-500 rounded text-black text-sm">Edit</button>
                          <button onClick={()=>deleteTask(t.id)} className="px-2 py-1 bg-red-600 rounded text-white text-sm">Delete</button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

      </div>
    </div>
  )
}

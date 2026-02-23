
import { Patient, ScreeningResult, LoginSession, AuthUser } from "../types";

const STORAGE_KEY_PATIENTS = 'gram_swasthya_patients';
const STORAGE_KEY_SCREENINGS = 'gram_swasthya_screenings';
const STORAGE_KEY_SESSIONS = 'gram_swasthya_sessions';
const STORAGE_KEY_USERS = 'gram_swasthya_registered_users';

class StorageService {
  private getLocal<T>(key: string): T[] {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  }

  private saveLocal<T>(key: string, data: T[]) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  getRegisteredUsers(): AuthUser[] {
    return this.getLocal<AuthUser>(STORAGE_KEY_USERS);
  }

  saveUser(user: AuthUser) {
    const users = this.getRegisteredUsers();
    const index = users.findIndex(u => u.id === user.id || u.username === user.username);
    if (index > -1) {
      users[index] = { ...users[index], ...user };
    } else {
      users.push(user);
    }
    this.saveLocal(STORAGE_KEY_USERS, users);
  }

  findUserByUsername(username: string): AuthUser | undefined {
    return this.getRegisteredUsers().find(u => u.username.toLowerCase() === username.toLowerCase());
  }

  getPatients(): Patient[] {
    return this.getLocal<Patient>(STORAGE_KEY_PATIENTS);
  }

  savePatient(patient: Patient) {
    const patients = this.getPatients();
    const index = patients.findIndex(p => p.id === patient.id);
    if (index > -1) {
      patients[index] = { ...patient };
    } else {
      patients.push({ ...patient, isSynced: false });
    }
    this.saveLocal(STORAGE_KEY_PATIENTS, patients);
  }

  getScreenings(): ScreeningResult[] {
    return this.getLocal<ScreeningResult>(STORAGE_KEY_SCREENINGS);
  }

  saveScreening(result: ScreeningResult) {
    const results = this.getScreenings();
    const index = results.findIndex(r => r.id === result.id);
    if (index > -1) {
      results[index] = result;
    } else {
      results.push(result);
    }
    this.saveLocal(STORAGE_KEY_SCREENINGS, results);
  }

  updateScreeningFeedback(id: string, feedback: ScreeningResult['clinicalFeedback']) {
    const results = this.getScreenings();
    const index = results.findIndex(r => r.id === id);
    if (index > -1) {
      results[index].clinicalFeedback = feedback;
      this.saveLocal(STORAGE_KEY_SCREENINGS, results);
    }
  }

  getPendingScreenings(): ScreeningResult[] {
    return this.getScreenings().filter(s => !s.isSynced);
  }

  getPendingPatients(): Patient[] {
    return this.getPatients().filter(p => !p.isSynced);
  }

  getSessions(): LoginSession[] {
    return this.getLocal<LoginSession>(STORAGE_KEY_SESSIONS);
  }

  logSession(session: LoginSession) {
    const sessions = this.getSessions();
    const updated = [session, ...sessions].slice(0, 50);
    this.saveLocal(STORAGE_KEY_SESSIONS, updated);
  }

  async syncToCloud(): Promise<boolean> {
    return new Promise((resolve) => {
      // Simulate network delay for cloud sync
      setTimeout(() => {
        // 1. Sync Patients
        const patients = this.getPatients();
        const updatedPatients = patients.map(p => ({ ...p, isSynced: true }));
        this.saveLocal(STORAGE_KEY_PATIENTS, updatedPatients);

        // 2. Sync Screenings
        const screenings = this.getScreenings();
        const updatedScreenings = screenings.map(s => ({ ...s, isSynced: true }));
        this.saveLocal(STORAGE_KEY_SCREENINGS, updatedScreenings);

        const timestamp = Date.now();
        localStorage.setItem('gram_swasthya_last_sync', timestamp.toString());
        resolve(true);
      }, 2000);
    });
  }

  getLastSync(): number | null {
    const sync = localStorage.getItem('gram_swasthya_last_sync');
    return sync ? parseInt(sync) : null;
  }
}

export const storageService = new StorageService();

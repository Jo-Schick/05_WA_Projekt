import {inject, Injectable} from "@angular/core";
import {SupabaseClientService} from "./supabase-client.service";
import {Capacitor} from "@capacitor/core";

@Injectable({providedIn: 'root'})
export class AuthService {

  private supabase = inject(SupabaseClientService).client;

  async getUser() {
    const {data} = await this.supabase.auth.getUser();
    return data.user;
  }

  async signIn(email: string, password: string) {
    return this.supabase.auth.signInWithPassword({email, password});
  }

  async signOut() {
    return this.supabase.auth.signOut();
  }

  async signUp(email: string, password: string, username: string) {
    const redirectUrl: string = Capacitor.isNativePlatform() ? 'capacitor://localhost' : window.location.origin;
    return this.supabase.auth.signUp({
      email,
      password,
      options: {
        data: {username},
        emailRedirectTo: redirectUrl
      }
    });
  }

  async resetPasswordForEmail(email: string) {
    return this.supabase.auth.resetPasswordForEmail(email);
  }

  async updatePassword(password: string) {
    return this.supabase.auth.updateUser({password});
  }

  async isAuthenticated(): Promise<boolean> {
    return !!(await this.getSession());
  }

  private async getSession() {
    const {data} = await this.supabase.auth.getSession();
    return data.session;
  }
}

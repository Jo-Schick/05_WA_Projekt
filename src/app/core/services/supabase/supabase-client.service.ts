import {Injectable} from '@angular/core';
import {createClient, LockFunc, navigatorLock, SupabaseClient} from '@supabase/supabase-js';
import {environment} from '../../../../environments/environment';

@Injectable({providedIn: 'root'})
export class SupabaseClientService {
    readonly client: SupabaseClient;

    constructor() {
        console.log("SUPABASE CLIENT INIT");
        this.client = createClient(
            environment.supabaseUrl,
            environment.supabaseKey/*,
            {
                auth: {
                    // https://github.com/supabase/supabase-js/issues/936
                    lock: (name, timeout, fn) => fn()
                }
            }*/
        );
    }
}

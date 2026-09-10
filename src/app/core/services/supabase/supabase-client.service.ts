import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../../models/database.types';

import { environment } from '../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseClientService {
    readonly client: SupabaseClient;

    constructor() {
        this.client = createClient<Database>(environment.supabaseUrl, environment.supabaseKey);
    }
}

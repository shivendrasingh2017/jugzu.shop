import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { User, Address } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'https://api.jugzu.shop/api';
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);

  constructor(private http: HttpClient) {
    this.checkExistingUser();
  }

  private checkExistingUser(): void {
    const currentUser = localStorage.getItem('currentUser');
    if (currentUser) {
      const user = JSON.parse(currentUser);
      // Ensure role is set
      if (!user.role) {
        user.role = 'user';
      }
      this.currentUserSubject.next(user);
      this.isAuthenticatedSubject.next(true);
    }
  }

  login(phoneNumber: string): Observable<{ success: boolean; message: string; user?: User }> {
    return new Observable(observer => {
      if (!phoneNumber || phoneNumber.length !== 10) {
        observer.next({ success: false, message: 'Invalid phone number. Please enter 10 digits.' });
        observer.complete();
        return;
      }

      this.http.post<{ success: boolean; message: string; user?: User }>(`${this.apiUrl}/auth/login`, { phoneNumber })
        .subscribe(response => {
          if (response.success && response.user) {
            response.user.role = response.user.role || 'user';
            localStorage.setItem('currentUser', JSON.stringify(response.user));
            this.currentUserSubject.next(response.user);
            this.isAuthenticatedSubject.next(true);
          }
          observer.next(response);
          observer.complete();
        }, error => {
          observer.next({ success: false, message: 'Login failed', user: undefined });
          observer.complete();
        });
    });
  }

  adminLogin(loginId: string, password: string): Observable<{ success: boolean; message: string; user?: User }> {
    return new Observable(observer => {
      this.http.post<{ success: boolean; message: string; user?: User }>(`${this.apiUrl}/auth/admin-login`, { loginId, password })
        .subscribe(response => {
          if (response.success && response.user) {
            response.user.role = response.user.role || 'user';
            localStorage.setItem('currentUser', JSON.stringify(response.user));
            this.currentUserSubject.next(response.user);
            this.isAuthenticatedSubject.next(true);
          }
          observer.next(response);
          observer.complete();
        }, error => {
          const message = error?.error?.message || 'Admin login failed';
          observer.next({ success: false, message, user: undefined });
          observer.complete();
        });
    });
  }

  logout(): void {
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
  }

  getCurrentUser(): Observable<User | null> {
    return this.currentUserSubject.asObservable();
  }

  isAuthenticated(): Observable<boolean> {
    return this.isAuthenticatedSubject.asObservable();
  }

  isAdmin(): Observable<boolean> {
    return this.currentUserSubject.pipe(
      map(user => user?.role === 'admin')
    );
  }

  updateUserProfile(name: string, email?: string): Observable<{ success: boolean; message: string; user?: User }> {
    const user = this.currentUserSubject.value;
    if (!user) {
      return new Observable(observer => {
        observer.next({ success: false, message: 'User not found' });
        observer.complete();
      });
    }

    return new Observable(observer => {
      this.http.put<{ success: boolean; message: string; user?: User }>(`${this.apiUrl}/users/${user.id}/profile`, { name, email })
        .subscribe(response => {
          if (response.success && response.user) {
            localStorage.setItem('currentUser', JSON.stringify(response.user));
            this.currentUserSubject.next(response.user);
          }
          observer.next(response);
          observer.complete();
        }, error => {
          observer.next({ success: false, message: 'Profile update failed' });
          observer.complete();
        });
    });
  }

  uploadProfileAvatar(file: File): Observable<{ success: boolean; message: string; user?: User }> {
    const user = this.currentUserSubject.value;
    if (!user) {
      return new Observable(observer => {
        observer.next({ success: false, message: 'User not found' });
        observer.complete();
      });
    }

    const formData = new FormData();
    formData.append('avatar', file);

    return new Observable(observer => {
      this.http.post<{ success: boolean; message: string; user?: User }>(`${this.apiUrl}/users/${user.id}/avatar`, formData)
        .subscribe(response => {
          if (response.success && response.user) {
            localStorage.setItem('currentUser', JSON.stringify(response.user));
            this.currentUserSubject.next(response.user);
          }
          observer.next(response);
          observer.complete();
        }, error => {
          observer.next({ success: false, message: 'Avatar upload failed' });
          observer.complete();
        });
    });
  }

  addAddress(address: Address): Observable<{ success: boolean; message: string; user?: User }> {
    const user = this.currentUserSubject.value;
    if (!user) {
      return new Observable(observer => {
        observer.next({ success: false, message: 'User not found' });
        observer.complete();
      });
    }

    return new Observable(observer => {
      this.http.post<{ success: boolean; message: string; user?: User }>(`${this.apiUrl}/users/${user.id}/addresses`, address)
        .subscribe(response => {
          if (response.success && response.user) {
            localStorage.setItem('currentUser', JSON.stringify(response.user));
            this.currentUserSubject.next(response.user);
          }
          observer.next(response);
          observer.complete();
        }, error => {
          observer.next({ success: false, message: 'Add address failed' });
          observer.complete();
        });
    });
  }

  updateAddress(addressId: string, address: Partial<Address>): Observable<{ success: boolean; message: string; user?: User }> {
    const user = this.currentUserSubject.value;
    if (!user) {
      return new Observable(observer => {
        observer.next({ success: false, message: 'User not found' });
        observer.complete();
      });
    }

    return new Observable(observer => {
      this.http.put<{ success: boolean; message: string; user?: User }>(`${this.apiUrl}/users/${user.id}/addresses/${addressId}`, address)
        .subscribe(response => {
          if (response.success && response.user) {
            localStorage.setItem('currentUser', JSON.stringify(response.user));
            this.currentUserSubject.next(response.user);
          }
          observer.next(response);
          observer.complete();
        }, error => {
          observer.next({ success: false, message: 'Update address failed' });
          observer.complete();
        });
    });
  }

  deleteAddress(addressId: string): Observable<{ success: boolean; message: string; user?: User }> {
    const user = this.currentUserSubject.value;
    if (!user) {
      return new Observable(observer => {
        observer.next({ success: false, message: 'User not found' });
        observer.complete();
      });
    }

    return new Observable(observer => {
      this.http.delete<{ success: boolean; message: string; user?: User }>(`${this.apiUrl}/users/${user.id}/addresses/${addressId}`)
        .subscribe(response => {
          if (response.success && response.user) {
            localStorage.setItem('currentUser', JSON.stringify(response.user));
            this.currentUserSubject.next(response.user);
          }
          observer.next(response);
          observer.complete();
        }, error => {
          observer.next({ success: false, message: 'Delete address failed' });
          observer.complete();
        });
    });
  }
}

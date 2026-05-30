import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { User, Address } from '../../models/product.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {

  // Properly typed so the template resolves user.addresses, user.name, etc.
  user$!: Observable<User | null>;

  profileData = {
    name: '',
    phoneNumber: '',
    email: ''
  };

  avatarFile: File | null = null;
  avatarPreview: string | null = null;

  newAddress: Address = {
    fullName: '',
    phoneNumber: '',
    street: '',
    city: '',
    state: '',
    pincode: ''
  };

  showAddressForm = false;

  constructor(private authService: AuthService) {
    this.user$ = this.authService.getCurrentUser() as Observable<User | null>;
  }

  ngOnInit(): void {
    this.user$.subscribe((user: User | null) => {
      if (user) {
        this.profileData.name = user.name;
        this.profileData.phoneNumber = user.phoneNumber;
        this.profileData.email = user.email || '';
        this.avatarPreview = user.avatar ? this.getAvatarUrl(user.avatar) : null;
      }
    });
  }

  updateProfile(): void {
    this.authService.updateUserProfile(this.profileData.name, this.profileData.email)
      .subscribe(result => {
        if (result.success) {
          alert(result.message);
        }
      });
  }

  addNewAddress(): void {
    const { fullName, phoneNumber, street, city, state, pincode } = this.newAddress;
    if (fullName && phoneNumber && street && city && state && pincode) {
      this.authService.addAddress(this.newAddress).subscribe(result => {
        if (result.success) {
          this.newAddress = { fullName: '', phoneNumber: '', street: '', city: '', state: '', pincode: '' };
          this.showAddressForm = false;
          alert('Address added successfully!');
        }
      });
    } else {
      alert('Please fill all fields');
    }
  }

  deleteAddress(addressId: string): void {
    if (confirm('Are you sure you want to delete this address?')) {
      this.authService.deleteAddress(addressId).subscribe(result => {
        if (result.success) {
          alert('Address deleted successfully!');
        }
      });
    }
  }

  onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files[0];
    if (file) {
      this.avatarFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.avatarPreview = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  uploadAvatar(): void {
    if (!this.avatarFile) {
      alert('Please select an image to upload.');
      return;
    }

    this.authService.uploadProfileAvatar(this.avatarFile).subscribe(result => {
      if (result.success) {
        alert(result.message);
        this.avatarFile = null;
      } else {
        alert(result.message);
      }
    });
  }

  getAvatarUrl(avatar: string): string {
    if (!avatar) return 'https://via.placeholder.com/100x100?text=User';
    if (avatar.startsWith('http')) return avatar;
    const path = avatar.startsWith('/') ? avatar : '/' + avatar;
    return `https://api.jugzu.shop${path}`;
  }

  logout(): void {
    if (confirm('Are you sure you want to logout?')) {
      this.authService.logout();
      alert('Logged out successfully!');
    }
  }
}
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  phoneNumber = '';
  errorMessage = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  login(): void {
    this.errorMessage = '';
    if (this.phoneNumber.length === 10) {
      this.authService.login(this.phoneNumber).subscribe(result => {
        if (result.success) {
          this.router.navigate(['/']);
        } else {
          this.errorMessage = result.message;
        }
      });
    } else {
      this.errorMessage = 'Please enter a valid 10-digit mobile number';
    }
  }
}
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css'
})
export class ContactComponent {
 contact = {
    name: '',
    email: '',
    phone: '',
    message: ''
  };

  submitContact() {
    console.log('Contact Form Data:', this.contact);
    alert('Thank you for contacting Jugzu Shop. We will get back to you soon.');

    this.contact = {
      name: '',
      email: '',
      phone: '',
      message: ''
    };
  }
}

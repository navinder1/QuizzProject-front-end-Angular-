import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';  

interface Register {
  email: string;
  userName: string;
  mobileNumber: string;
  password: string;
}

@Component({
  selector: 'app-register',
  standalone: false,
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']  
})
export class RegisterComponent implements OnInit {

  user: Register = {
    email: '',
    userName: '',
    mobileNumber: '',
    password: ''
  };

  constructor(private http: HttpClient, private router: Router) {}  

  ngOnInit(): void {}

  register(): void {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });

    this.http.post('http://localhost:8080/api/User/register', this.user, { headers })
      .subscribe({
        next: (response) => {
          console.log('Registered successfully:', response);
          
          this.router.navigate(['/']);  
        },
        error: (error) => {
          console.error('Registration error:', error);
          alert('Registration failed. Please try again.');
        }
      });
  }
}

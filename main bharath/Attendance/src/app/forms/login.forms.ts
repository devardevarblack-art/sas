import { FormGroup, FormControl, Validators } from "@angular/forms";
import { LoginForm } from "../models/login.model";
import { FormInputConfig } from "../models/forms.model";

export const loginForm = new FormGroup<LoginForm>({
    username: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
});

export  const LoginFormInputConfigs:FormInputConfig<LoginForm>[] =[
    {
        label:'Username',
        placeholder:'Enter your username',
        type:'text',
        errorMessage:'Username is required',    
        isRequired:true,
        controlName:'username',
        control:loginForm.controls.username
    },
    {   
        label:'Password',
        placeholder:'Enter your password',
        type:'password',
        errorMessage:'Password is required',    
        isRequired:true,
        controlName:'password',
        control:loginForm.controls.password
    }
]
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import styled from "styled-components";
import axiosInstance from "../api/axiosInstance";
import logoSvg from "../assets/logo.svg";
import { isValidEmail, isValidTunisianMobile, sanitizePhoneInput, passwordProblems, profileErrors, dateInputLimit } from "../utils/validators";

gsap.registerPlugin();

/* ───────── CONTAINER ───────── */
const RegisterContainer = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--background);
`;

/* ───────── CARD ───────── */
const RegisterCard = styled.div`
  background: rgba(28, 28, 35, 0.85);
  backdrop-filter: blur(20px);
  border-radius: 20px;
  padding: 3rem;
  width: 100%;
  max-width: 480px;
  box-shadow: 0 30px 60px rgba(0, 0, 0, 0.6);

  opacity: 0;
  transform: translateY(40px) scale(0.95);

  @media (max-width: 768px) {
    padding: 2rem;
    margin: 1rem;
  }
`;

/* ───────── LOGO ───────── */
const LogoContainer = styled.div`
  display: flex;
  justify-content: center;
  margin-bottom: 1.8rem;

  img {
    height: 55px;
    transition: 0.3s;
  }

  &:hover img {
    transform: scale(1.05);
  }
`;

/* ───────── TEXT ───────── */
const Title = styled.h1`
  text-align: center;
  font-size: 2rem;
  font-weight: 800;
  margin-bottom: 0.3rem;

  background: linear-gradient(90deg, #57D53B, #57D53B);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
`;

const Subtitle = styled.p`
  text-align: center;
  color: rgba(255,255,255,0.6);
  margin-bottom: 2rem;
`;

/* ───────── FORM ───────── */
const FormGroup = styled.div`
  margin-bottom: 1.3rem;
`;

const Label = styled.label`
  font-size: 0.85rem;
  color: rgba(255,255,255,0.8);
  margin-bottom: 0.4rem;
  display: block;
`;

const Input = styled.input`
  width: 100%;
  padding: 0.9rem;
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.1);
  background: rgba(20,20,25,0.9);
  color: white;

  &:focus {
    outline: none;
    border-color: #57D53B;
    box-shadow: 0 0 12px rgba(87,213,59,0.3);
  }
`;

/* ───────── BUTTON ───────── */
const SubmitButton = styled.button`
  width: 100%;
  margin-top: 1rem;
  padding: 1rem;
  border-radius: 25px;
  font-weight: 600;
  cursor: pointer;

  background: linear-gradient(135deg, #57D53B, rgba(87,213,59,0.8));
  border: none;
  color: white;

  transition: 0.3s;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 25px rgba(87,213,59,0.4);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

/* ───────── INVITE BANNER ───────── */
const InviteBanner = styled.div`
  margin-bottom: 1rem;
  padding: 0.8rem 1rem;
  border-radius: 10px;
  font-size: 0.85rem;
  text-align: center;
  line-height: 1.5;

  ${({ $tone }) => ($tone === "ok"
    ? `background: rgba(87,213,59,0.12); border: 1px solid rgba(87,213,59,0.3); color: #8fe36f;`
    : `background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.2); color: #ff6b6b;`)}
`;

/* ───────── MESSAGE ───────── */
const Message = styled.div`
  margin-bottom: 1rem;
  padding: 0.8rem;
  border-radius: 10px;
  text-align: center;

  background: rgba(239,68,68,0.1);
  color: #ff6b6b;
`;

const Hint = styled.div`
  margin-top: 0.4rem;
  font-size: 0.78rem;
  line-height: 1.4;
  color: ${p => (p.$tone === "bad" ? "#ff6b6b" : p.$tone === "ok" ? "#57D53B" : "rgba(255,255,255,0.55)")};
`;

/* ───────── FOOTER ───────── */
const SwitchText = styled.p`
  text-align: center;
  margin-top: 1.5rem;
  color: rgba(255,255,255,0.6);

  span {
    color: #57D53B;
    cursor: pointer;
    font-weight: 600;
  }
`;

/* ───────── COMPONENT ───────── */
const Register = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    passport: "",
    address: "",
    phoneNumber: "",
    dob: "",
    birthPlace: "",
    nationality: "",
    gender: "",
    passportAuthority: "",
    passportIssued: "",
    passportExpires: ""
  });

  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inviteToken = new URLSearchParams(window.location.search).get("invite") || null;
  const [inviteStatus, setInviteStatus] = useState(inviteToken ? "loading" : null); // loading | valid | invalid
  const [inviteEmail, setInviteEmail] = useState(null);

  const cardRef = useRef(null);

  /* ───────── ANIMATION ───────── */
  useEffect(() => {
    gsap.to(cardRef.current, {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 1,
      ease: "power3.out"
    });
  }, []);

  /* ───────── INVITE VALIDATION ───────── */
  useEffect(() => {
    if (!inviteToken) return;
    let active = true;
    const check = async () => {
      try {
        const res = await axiosInstance.get(`/public-invites/${encodeURIComponent(inviteToken)}`);
        if (!active) return;
        if (res.data?.valid) {
          setInviteStatus("valid");
          if (res.data.email) {
            setInviteEmail(res.data.email);
            setFormData(prev => ({ ...prev, email: res.data.email }));
          }
        } else {
          setInviteStatus("invalid");
        }
      } catch (err) {
        if (!active) return;
        setInviteStatus("invalid");
        setMessage(err.response?.data?.message || "This invitation link is invalid or has expired.");
      }
    };
    check();
    return () => { active = false; };
  }, [inviteToken]);

  /* ───────── HANDLERS ───────── */
  const [touched, setTouched] = useState({});
  const markTouched = (e) => setTouched(prev => ({ ...prev, [e.target.name]: true }));

  const handleChange = (e) => {
    const { name } = e.target;
    let value = e.target.value;
    if (name === "phoneNumber") value = sanitizePhoneInput(value);   // chiffres, +, espace, - uniquement
    if (name === "email") value = value.replace(/\s/g, "");          // pas d'espaces dans l'email
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Erreurs de validation (mêmes règles que le backend)
  const pwdProblems = passwordProblems(formData.password);
  const errors = {
    email: !formData.email ? "" : (isValidEmail(formData.email) ? "" : "Adresse email invalide (ex. nom@domaine.com)."),
    phoneNumber: !formData.phoneNumber ? "" : (isValidTunisianMobile(formData.phoneNumber) ? "" : "Mobile tunisien : 8 chiffres commençant par 2, 4, 5 ou 9 (+216 facultatif)."),
    password: !formData.password ? "" : (pwdProblems.length ? `Il manque : ${pwdProblems.join(", ")}.` : ""),
    confirmPassword: !formData.confirmPassword ? "" : (formData.password === formData.confirmPassword ? "" : "Les mots de passe ne correspondent pas.")
  };
  const profErrs = profileErrors(formData);
  const formValid = isValidEmail(formData.email)
    && Object.keys(profErrs).length === 0
    && isValidTunisianMobile(formData.phoneNumber)
    && pwdProblems.length === 0
    && formData.password === formData.confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setTouched({ email: true, phoneNumber: true, password: true, confirmPassword: true, dob: true, birthPlace: true, nationality: true, gender: true, passportAuthority: true, passportIssued: true, passportExpires: true });

    if (!isValidEmail(formData.email)) { setMessage("Adresse email invalide."); return; }
    if (pwdProblems.length) { setMessage(`Mot de passe trop faible : il manque ${pwdProblems.join(", ")}.`); return; }
    if (formData.password !== formData.confirmPassword) { setMessage("Les mots de passe ne correspondent pas."); return; }
    if (!isValidTunisianMobile(formData.phoneNumber)) { setMessage("Numéro invalide : mobile tunisien de 8 chiffres commençant par 2, 4, 5 ou 9."); return; }
    const firstProfErr = Object.values(profErrs)[0];
    if (firstProfErr) { setMessage(firstProfErr); return; }

    setIsSubmitting(true);

    try {
      const regRes = await axiosInstance.post("/auth/register", {
        ...formData,
        email: formData.email.trim().toLowerCase(),
        role: "USER",
        inviteToken: inviteToken || undefined
      });

      // Mémorise ce qui vient d'être saisi pour pré-remplir le formulaire « Study in Italy »
      try {
        localStorage.setItem("prefillStudyForm", JSON.stringify({
          fullName: `${formData.firstName} ${formData.lastName}`.trim(),
          phoneNumber: formData.phoneNumber,
          email: formData.email.trim().toLowerCase(),
          city: formData.address.trim(),
          passportStatus: formData.passport ? "Oui" : "",
          registrationToken: regRes?.data?.studyFormToken || ""
        }));
      } catch (_) { /* stockage indisponible : le formulaire restera simplement vide */ }

      // smooth success animation
      gsap.to(cardRef.current, {
        scale: 0.9,
        opacity: 0,
        duration: 0.5
      });

      setTimeout(() => {
        navigate("/study-form?registered=1");
      }, 500);

    } catch (err) {
      setMessage(err.response?.data?.message || "Registration failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <RegisterContainer>
      <RegisterCard ref={cardRef}>
        <LogoContainer>
          <img src={logoSvg} alt="logo" />
        </LogoContainer>

        <Title>Create Account</Title>
        <Subtitle>Start your journey to Italy</Subtitle>

        {inviteStatus === "valid" && (
          <InviteBanner $tone="ok">
            You have been invited. {inviteEmail ? `Create your account with ${inviteEmail}.` : "Create your account to get started."}
          </InviteBanner>
        )}
        {inviteStatus === "invalid" && (
          <InviteBanner $tone="bad">
            This invitation link is invalid or has expired. You can still register normally below.
          </InviteBanner>
        )}

        {message && <Message>{message}</Message>}

        <form onSubmit={handleSubmit}>
          <FormGroup>
            <Label>First Name</Label>
            <Input name="firstName" onChange={handleChange} required />
          </FormGroup>

          <FormGroup>
            <Label>Last Name</Label>
            <Input name="lastName" onChange={handleChange} required />
          </FormGroup>

          <FormGroup>
            <Label>Email</Label>
            <Input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={markTouched}
              autoComplete="email"
              inputMode="email"
              maxLength={254}
              required
              readOnly={inviteStatus === "valid" && !!inviteEmail}
              style={inviteStatus === "valid" && inviteEmail ? { opacity: 0.7, cursor: "not-allowed" } : undefined}
            />
            {touched.email && errors.email && <Hint $tone="bad">{errors.email}</Hint>}
          </FormGroup>

          <FormGroup>
            <Label>Password</Label>
            <Input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              onBlur={markTouched}
              autoComplete="new-password"
              maxLength={72}
              required
            />
            <Hint $tone={formData.password ? (pwdProblems.length ? "bad" : "ok") : undefined}>
              {formData.password && !pwdProblems.length
                ? "Mot de passe fort ✓"
                : (formData.password ? errors.password : "10 caractères min., une minuscule, une majuscule, un chiffre, un symbole, sans espace.")}
            </Hint>
          </FormGroup>

          <FormGroup>
            <Label>Confirm Password</Label>
            <Input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              onBlur={markTouched}
              autoComplete="new-password"
              maxLength={72}
              required
            />
            {errors.confirmPassword && <Hint $tone="bad">{errors.confirmPassword}</Hint>}
          </FormGroup>

          <FormGroup>
            <Label>Date of birth</Label>
            <Input type="date" name="dob" value={formData.dob} onChange={handleChange} onBlur={markTouched}
              min={dateInputLimit(-100)} max={dateInputLimit(-14)} style={{ colorScheme: "dark" }} required />
            {touched.dob && profErrs.dob && <Hint $tone="bad">{profErrs.dob}</Hint>}
          </FormGroup>

          <FormGroup>
            <Label>Birth place</Label>
            <Input name="birthPlace" value={formData.birthPlace} onChange={handleChange} onBlur={markTouched}
              placeholder="Sfax" maxLength={120} required />
            {touched.birthPlace && profErrs.birthPlace && <Hint $tone="bad">{profErrs.birthPlace}</Hint>}
          </FormGroup>

          <FormGroup>
            <Label>Nationality</Label>
            <Input name="nationality" value={formData.nationality} onChange={handleChange} onBlur={markTouched}
              placeholder="Tunisienne" maxLength={80} required />
            {touched.nationality && profErrs.nationality && <Hint $tone="bad">{profErrs.nationality}</Hint>}
          </FormGroup>

          <FormGroup>
            <Label>Gender</Label>
            <Input as="select" name="gender" value={formData.gender} onChange={handleChange} onBlur={markTouched}
              style={{ colorScheme: "dark" }} required>
              <option value="">Select</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </Input>
            {touched.gender && profErrs.gender && <Hint $tone="bad">{profErrs.gender}</Hint>}
          </FormGroup>

          <FormGroup>
            <Label>Passport number</Label>
            <Input name="passport" value={formData.passport} onChange={handleChange} maxLength={20} required />
          </FormGroup>

          <FormGroup>
            <Label>Passport issuing authority</Label>
            <Input name="passportAuthority" value={formData.passportAuthority} onChange={handleChange} onBlur={markTouched}
              placeholder="Ministère de l'Intérieur" maxLength={120} required />
            {touched.passportAuthority && profErrs.passportAuthority && <Hint $tone="bad">{profErrs.passportAuthority}</Hint>}
          </FormGroup>

          <FormGroup>
            <Label>Passport issued on</Label>
            <Input type="date" name="passportIssued" value={formData.passportIssued} onChange={handleChange} onBlur={markTouched}
              max={dateInputLimit(0)} style={{ colorScheme: "dark" }} required />
            {touched.passportIssued && profErrs.passportIssued && <Hint $tone="bad">{profErrs.passportIssued}</Hint>}
          </FormGroup>

          <FormGroup>
            <Label>Passport expires on</Label>
            <Input type="date" name="passportExpires" value={formData.passportExpires} onChange={handleChange} onBlur={markTouched}
              min={dateInputLimit(0)} style={{ colorScheme: "dark" }} required />
            {touched.passportExpires && profErrs.passportExpires && <Hint $tone="bad">{profErrs.passportExpires}</Hint>}
          </FormGroup>

          <FormGroup>
            <Label>Address</Label>
            <Input name="address" onChange={handleChange} required />
          </FormGroup>

          <FormGroup>
            <Label>Phone</Label>
            <Input
              type="tel"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              onBlur={markTouched}
              inputMode="numeric"
              autoComplete="tel"
              placeholder="98 123 456"
              maxLength={18}
              required
            />
            {touched.phoneNumber && errors.phoneNumber && <Hint $tone="bad">{errors.phoneNumber}</Hint>}
          </FormGroup>

          <SubmitButton disabled={isSubmitting || !formValid}>
            {isSubmitting ? "Creating..." : "Register"}
          </SubmitButton>
        </form>

        <SwitchText>
          Already have an account?{" "}
          <span onClick={() => navigate("/login")}>Login</span>
        </SwitchText>
      </RegisterCard>
    </RegisterContainer>
  );
};

export default Register;
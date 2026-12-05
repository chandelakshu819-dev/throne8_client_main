'use client';

import { Controller, useForm } from 'react-hook-form';
import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { studentEducationSchema, StudentEducationFormData } from '../schema';
import PickerModal from './PickerModal';
import CollegeAutocomplete from './CollegeAutocomplete';
import { RegistrationData } from '../interface';

const VALID_DEGREES = [
  // School
  '10th (Secondary)',
  '12th (Senior Secondary)',
  // Diploma / certificate
  'Diploma',
  'Polytechnic Diploma',
  'PG Diploma',
  'Certificate Course',
  'ITI',
  // Undergraduate
  'B.Tech',
  'B.E',
  'B.Sc',
  'B.Sc (Hons)',
  'BCA',
  'BBA',
  'B.Com',
  'B.Com (Hons)',
  'B.A',
  'B.A (Hons)',
  'B.Arch',
  'B.Des',
  'B.Pharm',
  'B.Ed',
  'B.Voc',
  'BMS',
  'BBM',
  'BFA',
  'BHM',
  'BJMC',
  'BPT',
  'B.Sc Nursing',
  'BDS',
  'BAMS',
  'BHMS',
  'MBBS',
  'LLB',
  'BA LLB',
  'BBA LLB',
  'Integrated B.Tech + M.Tech',
  'Integrated M.Sc',
  // Postgraduate
  'M.Tech',
  'M.E',
  'M.Sc',
  'MCA',
  'MBA',
  'PGDM',
  'M.Com',
  'M.A',
  'M.Arch',
  'M.Des',
  'M.Pharm',
  'M.Ed',
  'MFA',
  'MPT',
  'MD',
  'MS',
  'LLM',
  'MSW',
  'MBA (Executive)',
  // Doctorate
  'PhD',
  'M.Phil',
  'Post Doctorate',
  'Other',
];

const VALID_FIELDS = [
  // Computing & technology
  'Computer Science',
  'Computer Science and Engineering',
  'Information Technology',
  'Artificial Intelligence',
  'AI',
  'Artificial Intelligence and Machine Learning',
  'Artificial Intelligence and Data Science',
  'Machine Learning',
  'Data Science',
  'Data Analytics',
  'Cyber Security',
  'Cloud Computing',
  'Internet of Things (IoT)',
  'Blockchain',
  'Robotics',
  'Software Engineering',
  'Computer Applications',
  'Game Development',
  'Web Development',
  'Networking',
  // Engineering
  'Electronics',
  'Electronics and Communication',
  'Electronics and Telecommunication',
  'Electrical',
  'Electrical and Electronics',
  'Instrumentation',
  'Mechanical',
  'Mechatronics',
  'Civil',
  'Chemical',
  'Biotechnology',
  'Biomedical Engineering',
  'Aerospace',
  'Aeronautical',
  'Automobile',
  'Industrial Engineering',
  'Production Engineering',
  'Mining Engineering',
  'Metallurgy',
  'Marine Engineering',
  'Petroleum Engineering',
  'Agricultural Engineering',
  'Environmental Engineering',
  'Textile Engineering',
  'Food Technology',
  'Architecture',
  'Construction Management',
  // Science
  'Mathematics',
  'Statistics',
  'Physics',
  'Chemistry',
  'Biology',
  'Microbiology',
  'Biochemistry',
  'Zoology',
  'Botany',
  'Geology',
  'Environmental Science',
  'Agriculture',
  'Forestry',
  'Pharmacy',
  'Nursing',
  'Medicine',
  'Dentistry',
  'Physiotherapy',
  'Ayurveda',
  'Homoeopathy',
  'Veterinary Science',
  'Nutrition and Dietetics',
  // Business & commerce
  'Business Administration',
  'Finance',
  'Accounting',
  'Commerce',
  'Banking and Insurance',
  'Marketing',
  'Human Resource Management',
  'Operations Management',
  'International Business',
  'Entrepreneurship',
  'Supply Chain Management',
  'Business Analytics',
  'Economics',
  'Hotel Management',
  'Tourism and Travel',
  'Retail Management',
  // Arts, humanities, law & media
  'English',
  'Hindi',
  'History',
  'Political Science',
  'Sociology',
  'Psychology',
  'Philosophy',
  'Geography',
  'Public Administration',
  'Social Work',
  'Education',
  'Law',
  'Journalism and Mass Communication',
  'Film and Television',
  'Animation and Multimedia',
  'Fine Arts',
  'Graphic Design',
  'Fashion Design',
  'Interior Design',
  'Performing Arts',
  'Music',
  'Library Science',
  'Sports and Physical Education',
  'Other',
];

interface Props {
  onNext: (data: any) => void;
  onBack: () => void;
  initialData?: Partial<RegistrationData>;
  onDataChange?: (data: Partial<RegistrationData>) => void;
  serverErrors?: Record<string, string>;
  onClearServerError?: (field: string) => void;
}

export default function StudentEducation({
  onNext, onBack, initialData = {}, onDataChange = () => {}, serverErrors = {}, onClearServerError = () => {},
}: Props) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    formState: { errors },
  } = useForm<StudentEducationFormData>({
    resolver: zodResolver(studentEducationSchema),
    defaultValues: {
      collegeName: initialData.collegeName || '',
      degree: initialData.degree || '',
      fieldOfStudy: initialData.fieldOfStudy || '',
      graduationYear: initialData.graduationYear || '',
    },
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });

  const degreeValue = watch('degree') || '';
  const fieldOfStudyValue = watch('fieldOfStudy') || '';
  const collegeName = watch('collegeName') || '';
  const graduationYear = watch('graduationYear') || '';

  useEffect(() => {
    onDataChange({ collegeName, degree: degreeValue, fieldOfStudy: fieldOfStudyValue, graduationYear });
  }, [collegeName, degreeValue, fieldOfStudyValue, graduationYear, onDataChange]);

  const handleInvalid = () => {
    window.requestAnimationFrame(() => {
      const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
      firstInvalid?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstInvalid?.focus();
    });
  };

  const onSubmit = async (data: StudentEducationFormData) => {
    try {
      await onNext({
        collegeName: data.collegeName,
        degree: data.degree,
        fieldOfStudy: data.fieldOfStudy,
        graduationYear: data.graduationYear,
      });
    } catch (err) {
      console.error('Error submitting student education:', err);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div>
        <h2 className="text-4xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-[#4a3728] to-[#8b7355] mb-6">
          Education
        </h2>

        <form onSubmit={handleSubmit(onSubmit, handleInvalid)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="collegeName" className="block text-sm font-medium text-gray-700 mb-2">
              College/School Name
            </label>
            <Controller
              name="collegeName"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <CollegeAutocomplete
                  id="collegeName"
                  name={field.name}
                  value={field.value ?? ''}
                  onChange={(value) => {
                    field.onChange(value);
                    onClearServerError('collegeName');
                  }}
                  onBlur={field.onBlur}
                  ariaInvalid={!!errors.collegeName || !!serverErrors.collegeName}
                  ariaDescribedBy={errors.collegeName || serverErrors.collegeName ? 'signup-college-name-error' : undefined}
                  placeholder="Enter your college / school name"
                  className={`w-full text-black px-5 py-4 rounded-xl border ${errors.collegeName ? 'border-red-500' : 'border-[#4a3728]'
                    } focus:outline-none focus:ring-2 ${errors.collegeName ? 'focus:ring-red-500' : 'focus:ring-[#4a3728]'
                    } transition`}
                />
              )}
            />
            {(errors.collegeName?.message || serverErrors.collegeName) && (
              <p id="signup-college-name-error" role="alert" className="text-red-500 text-sm mt-2">• {errors.collegeName?.message || serverErrors.collegeName}</p>
            )}
          </div>

          <PickerModal
            id="signup-degree"
            label="Degree"
            placeholder="Select Degree"
            options={VALID_DEGREES}
            value={degreeValue}
            onChange={(val) => {
              setValue('degree', val, { shouldValidate: true, shouldTouch: true });
              onClearServerError('degree');
            }}
            error={errors.degree?.message || serverErrors.degree}
          />

          <PickerModal
            id="signup-field-of-study"
            label="Field of Study"
            placeholder="Select Field of Study"
            options={VALID_FIELDS}
            value={fieldOfStudyValue}
            onChange={(val) => {
              setValue('fieldOfStudy', val, { shouldValidate: true, shouldTouch: true });
              onClearServerError('fieldOfStudy');
            }}
            error={errors.fieldOfStudy?.message || serverErrors.fieldOfStudy}
          />

          <div>
            <label htmlFor="signup-graduation-year" className="block text-sm font-medium text-gray-700 mb-2">Graduation Year</label>
            <input
              {...register('graduationYear', { onChange: () => onClearServerError('graduationYear') })}
              id="signup-graduation-year"
              type="text"
              placeholder="e.g. 2025"
              maxLength={4}
              aria-invalid={!!errors.graduationYear || !!serverErrors.graduationYear}
              aria-describedby={errors.graduationYear || serverErrors.graduationYear ? 'signup-graduation-year-error' : undefined}
              className={`w-full text-black px-5 py-4 rounded-xl border ${errors.graduationYear ? 'border-red-500' : 'border-[#4a3728]'
                } focus:outline-none focus:ring-2 ${errors.graduationYear ? 'focus:ring-red-500' : 'focus:ring-[#4a3728]'
                } transition`}
            />
            {errors.graduationYear && (
              <p id="signup-graduation-year-error" role="alert" className="text-red-500 text-sm mt-2">• {errors.graduationYear.message}</p>
            )}
            {!errors.graduationYear && serverErrors.graduationYear && <p id="signup-graduation-year-error" role="alert" className="text-red-500 text-sm mt-2">{serverErrors.graduationYear}</p>}
          </div>

          <div className="flex justify-between pt-4">
            <button
              type="button"
              onClick={onBack}
              className="px-8 py-4 border border-gray-300 bg-gradient-to-r from-[#4a3728] to-[#8b7355] text-white rounded-xl font-semibold hover:bg-gray-50 transition"
            >
              Back
            </button>
            <button
              type="submit"
              className={`px-8 py-4 rounded-xl font-semibold transition shadow-lg
                bg-gradient-to-r from-[#4a3728] to-[#8b7355] text-white hover:opacity-90
              `}
            >
              Next
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
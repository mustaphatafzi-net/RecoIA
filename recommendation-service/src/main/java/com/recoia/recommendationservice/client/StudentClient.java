package com.recoia.recommendationservice.client;

import com.recoia.grpc.student.ProfileReply;
import com.recoia.grpc.student.ProfileRequest;
import com.recoia.grpc.student.SkillMessage;
import com.recoia.grpc.student.StudentProfileServiceGrpc;
import com.recoia.recommendationservice.client.dto.StudentData;
import com.recoia.recommendationservice.client.dto.StudentSkillData;
import com.recoia.recommendationservice.exception.ServiceUnavailableException;
import io.grpc.Status;
import io.grpc.StatusRuntimeException;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.TimeUnit;

/** Va chercher le profil d'un etudiant chez student-service, maintenant en gRPC (avant : REST). */
@Component
public class StudentClient {

    private final StudentProfileServiceGrpc.StudentProfileServiceBlockingStub stub;

    public StudentClient(StudentProfileServiceGrpc.StudentProfileServiceBlockingStub stub) {
        this.stub = stub;
    }

    public Optional<StudentData> getProfile(Long userId) {
        try {
            ProfileReply reply = stub.withDeadlineAfter(5, TimeUnit.SECONDS)   // n'attend pas plus de 5 s
                    .getProfile(ProfileRequest.newBuilder().setUserId(userId).build());

            List<StudentSkillData> skills = reply.getSkillsList().stream()
                    .map((SkillMessage s) -> new StudentSkillData(s.getSkillId(), s.getLevel()))
                    .toList();

            return Optional.of(new StudentData(
                    reply.getId(),
                    reply.getUserId(),
                    reply.getAcademicLevel().isEmpty() ? null : reply.getAcademicLevel(),
                    reply.getProfessionalGoal().isEmpty() ? null : reply.getProfessionalGoal(),
                    new HashSet<>(reply.getCategoryIdsList()),
                    skills));
        } catch (StatusRuntimeException e) {
            if (e.getStatus().getCode() == Status.Code.NOT_FOUND) {
                return Optional.empty();   // l'etudiant n'a pas encore rempli son profil
            }
            throw new ServiceUnavailableException("student-service indisponible");
        }
    }
}
